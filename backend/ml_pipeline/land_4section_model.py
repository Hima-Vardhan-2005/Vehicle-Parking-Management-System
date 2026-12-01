import os
import json
import time
import glob
import base64
import random
import zipfile
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, Any, Optional, List, Tuple

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from torchvision import models

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(os.path.dirname(BASE_DIR))
ARCHIVE_ZIP_PATH = os.path.join(PROJECT_ROOT, "archive.zip")
MODELS_DIR = os.path.join(BASE_DIR, "models")
DATASETS_DIR = os.path.join(BASE_DIR, "datasets")
LAND_DATASET_DIR = os.path.join(DATASETS_DIR, "land_4section")
LAND_MANIFEST_PATH = os.path.join(LAND_DATASET_DIR, "manifest.json")
MODEL_WEIGHTS_PATH = os.path.join(MODELS_DIR, "land_4section_model.pth")
MODEL_META_PATH = os.path.join(MODELS_DIR, "land_4section_meta.json")

os.makedirs(MODELS_DIR, exist_ok=True)

IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(3, 1, 1)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(3, 1, 1)
SECTIONS = ("sanitation", "lighting", "security_from_rain", "other")


class Land4SectionNet(nn.Module):
    """
    Fine-tuned MobileNetV2 Multi-Task Vision Model for Parking Land Assessment:
      1. sanitation (surface hygiene, absence of mud/debris/waste)
      2. lighting (daylight/LED illumination vs dark shadows vs glare)
      3. security_from_rain (covered roof/garage protection, drainage, puddle/runoff safety)
      4. other (road access, structural layout, perimeter security & bay usability)

    Uses LayerNorm (not BatchNorm) in all trainable heads so single-image online
    adaptation never corrupts running statistics.
    """

    def __init__(self, pretrained: bool = True):
        super().__init__()
        try:
            weights = models.MobileNet_V2_Weights.DEFAULT if pretrained else None
            backbone = models.mobilenet_v2(weights=weights)
        except Exception:
            backbone = models.mobilenet_v2(weights=None)

        self.features = backbone.features  # Output: (B, 1280, H/32, W/32)
        self.pool = nn.AdaptiveAvgPool2d((1, 1))

        self.shared_proj = nn.Sequential(
            nn.Linear(1280, 256),
            nn.LayerNorm(256),
            nn.ReLU(inplace=True),
            nn.Dropout(0.15),
        )

        self.heads = nn.ModuleDict({
            section: nn.ModuleDict({
                "score": nn.Sequential(
                    nn.Linear(256, 64),
                    nn.LayerNorm(64),
                    nn.ReLU(inplace=True),
                    nn.Linear(64, 1),
                    nn.Sigmoid(),
                ),
                "cls": nn.Sequential(
                    nn.Linear(256, 64),
                    nn.LayerNorm(64),
                    nn.ReLU(inplace=True),
                    nn.Linear(64, 3),
                ),
            })
            for section in SECTIONS
        })

    def forward(self, x: torch.Tensor) -> Dict[str, Dict[str, torch.Tensor]]:
        feat = self.pool(self.features(x))
        feat = torch.flatten(feat, 1)
        emb = self.shared_proj(feat)
        out: Dict[str, Dict[str, torch.Tensor]] = {}
        for section, head in self.heads.items():
            out[section] = {
                "score": head["score"](emb).squeeze(-1),
                "cls": head["cls"](emb),
            }
        return out


def decode_image_input(img_input: Any) -> Tuple[np.ndarray, bool]:
    """Decodes numpy array, file path, data URL base64, or HTTP URL to BGR image."""
    if isinstance(img_input, np.ndarray) and img_input.size > 0:
        return img_input, True

    if isinstance(img_input, str):
        clean = img_input.strip()
        if clean.startswith("data:image"):
            try:
                payload = clean.split(",", 1)[1] if "," in clean else clean
                img_bytes = base64.b64decode(payload)
                nparr = np.frombuffer(img_bytes, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                if img is not None:
                    return img, True
            except Exception as e:
                print(f"[Land4Section] Base64 decode error: {e}")

        elif clean.startswith("http://") or clean.startswith("https://"):
            try:
                import urllib.request
                req = urllib.request.Request(clean, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=10) as resp:
                    img_bytes = resp.read()
                    nparr = np.frombuffer(img_bytes, np.uint8)
                    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                    if img is not None:
                        return img, True
            except Exception as e:
                print(f"[Land4Section] URL fetch error: {e}")

        elif os.path.exists(clean):
            img = cv2.imread(clean)
            if img is not None:
                return img, True

    fallback = os.path.join(DATASETS_DIR, "lot_day_1.jpg")
    if os.path.exists(fallback):
        img = cv2.imread(fallback)
        if img is not None:
            return img, False

    return np.full((256, 256, 3), 128, dtype=np.uint8), False


def preprocess_for_net(img_bgr: np.ndarray, size: int = 128) -> torch.Tensor:
    rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    resized = cv2.resize(rgb, (size, size)).astype(np.float32) / 255.0
    chw = np.transpose(resized, (2, 0, 1))
    norm = (chw - IMAGENET_MEAN) / IMAGENET_STD
    return torch.from_numpy(norm).unsqueeze(0)


def _score_to_class(score_0_100: float) -> int:
    if score_0_100 >= 76.0:
        return 2  # Optimal / Good
    if score_0_100 >= 54.0:
        return 1  # Moderate
    return 0      # Needs Upgrade / Poor


def extract_visual_targets(img_bgr: np.ndarray, site_attrs: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Physically grounded visual telemetry and supervision targets across the 4 sections:
      - sanitation: distinguishes true mud/dirt/clutter texture from uniform warm-lit indoor concrete
      - lighting: uses median luminance, dark-shadow percentage, and glare ratio together
      - security_from_rain: detects indoor ceiling/LED fixtures vs open sky vs puddles/runoff
      - other: evaluates structural lines, layout regularity, and site attributes
    """
    site_attrs = site_attrs or {}
    h, w = img_bgr.shape[:2]
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)

    sat = hsv[:, :, 1].astype(np.float32)
    hue = hsv[:, :, 0].astype(np.float32)
    val = hsv[:, :, 2].astype(np.float32)

    # Lower 55% ground floor region
    ground_y = int(h * 0.45)
    g_gray = gray[ground_y:, :]
    g_hsv = hsv[ground_y:, :, :]
    g_lab = lab[ground_y:, :, :]

    # Identify high-gradient foreground objects (parked cars, bumpers, windshields, painted lines)
    # so bright/smooth car panels are NOT misclassified as mud or standing water puddles.
    g_blur = cv2.GaussianBlur(g_gray.astype(np.float32), (11, 11), 0)
    local_roughness = np.abs(g_gray.astype(np.float32) - g_blur)
    grad_x = cv2.Sobel(g_gray, cv2.CV_32F, 1, 0, ksize=3)
    grad_y = cv2.Sobel(g_gray, cv2.CV_32F, 0, 1, ksize=3)
    grad_mag = np.hypot(grad_x, grad_y)
    obj_boundary = ((grad_mag > 32.0) | (local_roughness > 12.0)).astype(np.uint8)
    near_vehicle_or_line = cv2.dilate(obj_boundary, np.ones((9, 9), np.uint8)) > 0

    # --- 1. Sanitation Visual Cues ---
    # True mud/unpaved earth has earthy color (Lab a>130, b>136) COMBINED with high local texture roughness,
    # whereas warm tungsten light on smooth concrete or a parked car is distinct.
    g_lap = np.abs(cv2.Laplacian(g_gray, cv2.CV_32F))
    rough_mean = float(np.mean(local_roughness))

    # Earthy brown / muddy pixels that also exhibit rough or mottled ground texture (not smooth warm concrete)
    earthy_color = (g_lab[:, :, 1].astype(np.float32) > 130) & (g_lab[:, :, 2].astype(np.float32) > 138) & (g_hsv[:, :, 1] > 42)
    mud_textured = earthy_color & (local_roughness > 7.5)
    mud_ratio = float(np.mean(mud_textured))
    # Detect warm brown/tan mud/soil hues (H 6..21) separately from sunlit yellow-green lawn medians (H 22..62)
    brown_soil_ratio = float(np.mean((g_hsv[:, :, 0] >= 6) & (g_hsv[:, :, 0] <= 21) & (g_lab[:, :, 1].astype(np.float32) > 129.0) & (g_hsv[:, :, 1] > 55) & (g_hsv[:, :, 2] > 28)))
    rough_green_overgrowth = float(np.mean((g_hsv[:, :, 0] > 32) & (g_hsv[:, :, 0] <= 62) & (g_hsv[:, :, 1] > 95) & (local_roughness > 11.0)))

    # Smoothness of paved concrete/asphalt floor (only reliable when not pitch-dark)
    clean_floor_mask = ((local_roughness < 14.0) & (g_hsv[:, :, 1] < 65) & (g_gray > 32)) | (
        (local_roughness < 10.0) & (g_hsv[:, :, 1] < 85) & (np.abs(g_lab[:, :, 1].astype(np.float32) - 128.0) < 6.0) & (g_gray > 45)
    )
    clean_floor_ratio = float(np.mean(clean_floor_mask))
    effective_mud_ratio = min(1.0, mud_ratio * 1.3 + brown_soil_ratio * 0.65 + rough_green_overgrowth * 0.25)
    # Landscaped trees/medians alongside clearly paved parking bays are not unpaved mud lots
    if clean_floor_ratio > 0.20:
        effective_mud_ratio *= max(0.28, 1.0 - (clean_floor_ratio - 0.20) * 1.4)
    clutter_index = float(np.std(g_lap))

    sanitation_img_score = (
        62.0
        + (clean_floor_ratio * 28.0)
        - (effective_mud_ratio * 48.0)
        - min(16.0, max(0.0, (rough_mean - 14.0) * 0.9))
    )
    if float(np.median(g_gray)) < 30.0:
        sanitation_img_score = min(sanitation_img_score, 58.0)

    surface = str(site_attrs.get("surface_condition", ""))
    if "Concrete" in surface:
        sanitation_img_score = sanitation_img_score * 0.65 + 91.0 * 0.35
    elif "Asphalt" in surface:
        sanitation_img_score = sanitation_img_score * 0.65 + 84.0 * 0.35
    elif "Gravel" in surface:
        sanitation_img_score = sanitation_img_score * 0.65 + 60.0 * 0.35
    elif "Unpaved" in surface or "Mud" in surface:
        sanitation_img_score = sanitation_img_score * 0.60 + 38.0 * 0.40

    sanitation_score = float(np.clip(sanitation_img_score, 28.0, 97.0))

    # --- 2. Lighting Visual Cues ---
    avg_luma = float(np.mean(gray))
    median_luma = float(np.median(gray))
    p75_luma = float(np.percentile(gray, 75))
    dark_ratio = float(np.mean(gray < 48))
    very_dark_ratio = float(np.mean(gray < 28))
    glare_ratio = float(np.mean(gray > 235))

    # Penalize heavily if median luminance is dim OR dark shadows cover >30% of frame
    if dark_ratio > 0.35 or median_luma < 65.0:
        base_light = 34.0 + (median_luma / 65.0) * 28.0 + (p75_luma / 255.0) * 14.0 - (very_dark_ratio * 22.0)
        lighting_img_score = min(68.0, base_light)
    elif glare_ratio > 0.14 or median_luma > 205.0:
        lighting_img_score = 72.0 - glare_ratio * 45.0 - max(0.0, (median_luma - 205.0) * 0.3)
    else:
        lighting_img_score = 92.0 - abs(median_luma - 125.0) * 0.12 - (dark_ratio * 30.0) - (glare_ratio * 30.0)

    light_attr = str(site_attrs.get("lighting_night_safety", ""))
    if "Bright" in light_attr or "Floodlight" in light_attr:
        lighting_img_score = lighting_img_score * 0.65 + 93.0 * 0.35
    elif "Moderate" in light_attr:
        lighting_img_score = lighting_img_score * 0.72 + 72.0 * 0.28
    elif "Dark" in light_attr:
        lighting_img_score = lighting_img_score * 0.60 + 38.0 * 0.40

    lighting_score = float(np.clip(lighting_img_score, 25.0, 97.0))

    # --- 3. Security from Rain Visual Cues ---
    # Check top sky band (top 26%) for real open sky rather than white/silver car roofs at mid-frame.
    sky_h = max(1, int(h * 0.26))
    sky_gray = gray[:sky_h, :]
    sky_hsv = hsv[:sky_h, :, :]
    sky_blur = cv2.GaussianBlur(sky_gray.astype(np.float32), (9, 9), 0)
    sky_smooth = np.abs(sky_gray.astype(np.float32) - sky_blur) < 9.0

    # Shaded top roof overhang (top 10% darker than ground -> garage entrance/shed roof)
    top_edge_h = max(1, int(h * 0.10))
    has_roof_overhang = float(np.mean(gray[:top_edge_h, :] < 105)) > 0.52

    blue_sky_ratio = float(np.mean(sky_smooth & (sky_hsv[:, :, 0] >= 92) & (sky_hsv[:, :, 0] <= 135) & (sky_hsv[:, :, 1] > 45) & (sky_gray > 75)))
    bright_sky_ratio = float(np.mean(sky_smooth & (sky_gray > 185) & (sky_hsv[:, :, 1] < 70)))
    if has_roof_overhang:
        bright_sky_ratio *= 0.20
    sky_exposure_ratio = float(np.clip(blue_sky_ratio + bright_sky_ratio * 0.85, 0.0, 1.0))

    upper_h = max(1, int(h * 0.42))
    upper_gray = gray[:upper_h, :]
    upper_bright_fixtures = float(np.mean(upper_gray > 205))
    upper_dark_ceiling = float(np.mean(upper_gray <= 95))
    top_band_hsv = hsv[:max(1, int(h * 0.28)), :, :]
    top_foliage_ratio = float(np.mean((top_band_hsv[:, :, 0] >= 15) & (top_band_hsv[:, :, 0] <= 85) & (top_band_hsv[:, :, 1] > 42)))
    upper_shaded_ceiling = float(np.mean(gray[:max(1, int(h * 0.24)), :] < 130))
    ceiling_darker_than_floor = float(np.mean(gray[:max(1, int(h * 0.18)), :])) < (float(np.mean(g_gray)) * 0.90)

    # Covered garage / shed indicator: ceiling lights in neutral shaded ceiling OR roof overhang blocking sky
    # (Excludes elevated outdoor cameras bordered by green/autumn trees or grass in upper region)
    cat_hint = str(site_attrs.get("category", ""))
    if cat_hint.startswith("open_") or cat_hint.startswith("rainy_"):
        is_indoor_covered = False
    elif cat_hint.startswith("covered_"):
        is_indoor_covered = True
    else:
        is_indoor_covered = top_foliage_ratio < 0.14 and (
            (
                0.003 <= upper_bright_fixtures <= 0.22
                and upper_dark_ceiling > 0.30
                and sky_exposure_ratio < 0.22
            )
            or (
                has_roof_overhang
                and ceiling_darker_than_floor
                and sky_exposure_ratio < 0.16
                and avg_luma > 34.0
                and effective_mud_ratio < 0.12
                and top_foliage_ratio < 0.09
            )
            or (
                upper_shaded_ceiling > 0.65
                and sky_exposure_ratio < 0.08
                and avg_luma > 38.0
                and effective_mud_ratio < 0.10
                and top_foliage_ratio < 0.08
            )
        )
    canopy_cover_pct = 85.0 if is_indoor_covered else max(0.0, min(40.0, (1.0 - sky_exposure_ratio) * 28.0 - 8.0))

    # Puddle glint ONLY on smooth flat un-bounded horizontal sheets (excludes white cars, bay lines, highlights)
    flat_puddle_mask = (
        (g_gray > 185)
        & (g_gray < 245)
        & (g_hsv[:, :, 1] < 32)
        & (local_roughness < 5.5)
        & (g_lap < 10.0)
        & (~near_vehicle_or_line)
    )
    puddle_glint_ratio = float(np.mean(flat_puddle_mask))
    if is_indoor_covered:
        # Smooth concrete reflections inside a roofed garage are not rain puddles
        puddle_glint_ratio *= 0.25

    if is_indoor_covered:
        rain_img_score = 89.0 - (puddle_glint_ratio * 20.0) - (effective_mud_ratio * 20.0)
    elif dark_ratio > 0.70 and upper_bright_fixtures < 0.002:
        rain_img_score = 46.0 - (effective_mud_ratio * 20.0)
    else:
        rain_img_score = (
            64.0
            - (sky_exposure_ratio * 24.0)
            - (puddle_glint_ratio * 28.0)
            - (effective_mud_ratio * 26.0)
        )

    drain_attr = str(site_attrs.get("water_drainage", ""))
    if "Adequate" in drain_attr:
        rain_img_score = rain_img_score * 0.70 + 84.0 * 0.30
    elif "Needs" in drain_attr:
        rain_img_score = rain_img_score * 0.65 + 44.0 * 0.35

    if "Unpaved" in surface or "Mud" in surface:
        rain_img_score = rain_img_score * 0.75 + 38.0 * 0.25

    rain_score = float(np.clip(rain_img_score, 26.0, 96.0))

    # --- 4. Other (Access, Terrain, Perimeter Security & Layout) Visual Cues ---
    edges = cv2.Canny(gray, 60, 160)
    edge_density = float(np.mean(edges > 0))
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=45, minLineLength=max(18, w // 12), maxLineGap=10)
    line_count = len(lines) if lines is not None else 0

    # If pitch-dark with almost no structural lines, score lower
    structural_score = 52.0 + min(30.0, line_count * 0.9) + min(10.0, edge_density * 45.0)
    if dark_ratio > 0.65 and line_count < 10:
        structural_score -= 14.0

    other_img_score = structural_score
    road = str(site_attrs.get("road_access_width", ""))
    slope = str(site_attrs.get("hill_slope_angle", ""))
    fencing = str(site_attrs.get("security_fencing", ""))

    attr_points = []
    if road:
        attr_points.append(93.0 if "Double" in road else (71.0 if "Single" in road else 46.0))
    if slope:
        attr_points.append(91.0 if ("Gentle" in slope or "Flat" in slope) else (70.0 if "Moderate" in slope else 46.0))
    if fencing:
        attr_points.append(92.0 if "Gated" in fencing else (74.0 if "Partial" in fencing else 50.0))
    if attr_points:
        other_img_score = other_img_score * 0.50 + float(np.mean(attr_points)) * 0.50

    other_score = float(np.clip(other_img_score, 32.0, 97.0))

    return {
        "scores": {
            "sanitation": round(sanitation_score, 2),
            "lighting": round(lighting_score, 2),
            "security_from_rain": round(rain_score, 2),
            "other": round(other_score, 2),
        },
        "classes": {s: _score_to_class(val_s) for s, val_s in (
            ("sanitation", sanitation_score),
            ("lighting", lighting_score),
            ("security_from_rain", rain_score),
            ("other", other_score),
        )},
        "visual_telemetry": {
            "paved_uniform_pct": round(clean_floor_ratio * 100, 1),
            "mud_debris_pct": round(effective_mud_ratio * 100, 1),
            "clutter_index": round(clutter_index, 1),
            "avg_luminance": round(avg_luma, 1),
            "median_luminance": round(median_luma, 1),
            "glare_pct": round(glare_ratio * 100, 1),
            "dark_shadow_pct": round(dark_ratio * 100, 1),
            "canopy_cover_pct": round(canopy_cover_pct, 1),
            "sky_exposure_pct": round(sky_exposure_ratio * 100, 1),
            "puddle_glint_pct": round(puddle_glint_ratio * 100, 1),
            "structural_lines_detected": int(line_count),
            "is_indoor_covered": bool(is_indoor_covered),
        },
    }


def _draw_parked_vehicle(img: np.ndarray, cx: int, cy: int, car_w: int, car_h: int, color_bgr: Tuple[int, int, int], rng: np.random.Generator) -> None:
    """Renders a realistic parked car (body, cabin glass, wheels, lights, drop shadow) onto a scene."""
    x1, y1 = max(2, cx - car_w // 2), max(2, cy - car_h // 2)
    x2, y2 = min(img.shape[1] - 2, cx + car_w // 2), min(img.shape[0] - 2, cy + car_h // 2)
    if x2 - x1 < 14 or y2 - y1 < 12:
        return

    # Under-car ground shadow
    cv2.ellipse(img, (cx, y2 - 2), (max(6, int((x2 - x1) * 0.52)), max(3, int((y2 - y1) * 0.14))), 0, 0, 360, (18, 20, 24), -1)

    # Tires
    tire_w = max(3, int((x2 - x1) * 0.14))
    tire_h = max(4, int((y2 - y1) * 0.22))
    cv2.rectangle(img, (x1 + 2, y2 - tire_h), (x1 + 2 + tire_w, y2), (22, 22, 26), -1)
    cv2.rectangle(img, (x2 - 2 - tire_w, y2 - tire_h), (x2 - 2, y2), (22, 22, 26), -1)

    # Lower body bumper & hood
    body_top = y1 + int((y2 - y1) * 0.34)
    cv2.rectangle(img, (x1, body_top), (x2, y2 - max(2, tire_h // 2)), color_bgr, -1)
    cv2.rectangle(img, (x1, body_top), (x2, y2 - max(2, tire_h // 2)), (40, 42, 46), 1)

    # Cabin & windshield trapezoid
    inset = max(3, int((x2 - x1) * 0.13))
    pts = np.array([
        [x1 + inset, y1],
        [x2 - inset, y1],
        [x2 - 2, body_top],
        [x1 + 2, body_top],
    ], dtype=np.int32)
    cv2.fillPoly(img, [pts], color_bgr)
    win_pts = np.array([
        [x1 + inset + 2, y1 + 3],
        [x2 - inset - 2, y1 + 3],
        [x2 - 5, body_top - 2],
        [x1 + 5, body_top - 2],
    ], dtype=np.int32)
    cv2.fillPoly(img, [win_pts], (38, 44, 54))

    # Headlights / taillights
    ly = body_top + max(3, int((y2 - body_top) * 0.35))
    lh = max(3, int((y2 - body_top) * 0.22))
    lw = max(4, int((x2 - x1) * 0.15))
    lamp_col = (210, 235, 255) if rng.random() > 0.45 else (50, 55, 215)
    cv2.rectangle(img, (x1 + 2, ly), (x1 + 2 + lw, ly + lh), lamp_col, -1)
    cv2.rectangle(img, (x2 - 2 - lw, ly), (x2 - 2, ly + lh), lamp_col, -1)


def _add_scene_cars(img: np.ndarray, floor_y: int, rng: np.random.Generator, count_range: Tuple[int, int] = (1, 3)) -> None:
    """Places 1-3 parked cars cleanly on the parking floor (including white/silver/dark cars)."""
    H, W = img.shape[:2]
    car_palette = [
        (235, 238, 240),  # White car
        (188, 192, 198),  # Silver car
        (60, 64, 70),     # Dark grey car
        (28, 30, 34),     # Black car
        (42, 46, 178),    # Red car
        (165, 92, 42),    # Blue car
    ]
    n_cars = int(rng.integers(count_range[0], count_range[1] + 1))
    slot_w = W // max(1, n_cars)
    for idx in range(n_cars):
        col = car_palette[int(rng.integers(0, len(car_palette)))]
        if n_cars == 1:
            cw = int(rng.integers(int(W * 0.36), int(W * 0.56)))
            ch = int(rng.integers(int(H * 0.28), int(H * 0.44)))
            cx = int(rng.integers(cw // 2 + 12, max(cw // 2 + 14, W - cw // 2 - 12)))
            cy = int(rng.integers(max(floor_y + 18, int(H * 0.56)), H - ch // 2 - 6))
        else:
            cw = int(rng.integers(max(24, int(slot_w * 0.58)), max(30, int(slot_w * 0.85))))
            ch = int(rng.integers(32, max(38, int((H - floor_y) * 0.52))))
            cx = idx * slot_w + slot_w // 2 + int(rng.integers(-6, 7))
            cy = int(rng.integers(max(floor_y + 20, int(H * 0.62)), max(floor_y + 24, H - ch // 2 - 6)))
        _draw_parked_vehicle(img, cx, cy, cw, ch, col, rng)


def _generate_balanced_synthetic_lots(
    rng: np.random.Generator,
    per_class: int = 18,
    per_cat_counts: Optional[Dict[str, int]] = None,
) -> List[Tuple[np.ndarray, Dict[str, Any]]]:
    """
    Generates diverse, physically realistic parking lot training scenes covering conditions
    across 6 categories — including parked cars in both covered garages and open lots —
    so the neural network does NOT confuse parked vehicles with rain damage or poor shelter.
    """
    samples: List[Tuple[np.ndarray, Dict[str, Any]]] = []
    H, W = 192, 192
    def _n(cat: str) -> int:
        return int(per_cat_counts.get(cat, per_class)) if per_cat_counts is not None else per_class

    # 1. Muddy / Unpaved / Debris Open Plots (Poor Sanitation, Poor Rain, Open)
    for _ in range(_n("open_muddy_unpaved")):
        img = np.zeros((H, W, 3), dtype=np.uint8)
        sky_val = int(rng.integers(185, 235))
        img[:50, :] = (sky_val, sky_val - 6, sky_val - 14)
        base_b, base_g, base_r = int(rng.integers(25, 55)), int(rng.integers(58, 96)), int(rng.integers(92, 148))
        ground = np.full((H - 50, W, 3), (base_b, base_g, base_r), dtype=np.int16)
        noise = rng.integers(-28, 28, (H - 50, W, 3))
        ground = np.clip(ground + noise, 0, 255).astype(np.uint8)
        for _p in range(int(rng.integers(2, 5))):
            cx, cy = int(rng.integers(20, W - 20)), int(rng.integers(20, H - 62))
            cv2.ellipse(ground, (cx, cy), (int(rng.integers(12, 34)), int(rng.integers(4, 12))), 0, 0, 360, (112, 118, 126), -1)
        img[50:, :] = ground
        if rng.random() < 0.50:
            _add_scene_cars(img, 70, rng, count_range=(1, 2))
        attrs = {"category": "open_muddy_unpaved", "surface_condition": "Unpaved / Mud Ground", "water_drainage": "Needs Drainage Upgrade", "lighting_night_safety": "Moderate Streetlight", "security_fencing": "Open Boundary"}
        samples.append((img, attrs))

    # 2. Pitch-Dark / Poorly Lit Open Lots (Low Lighting, Uncovered Rain Risk)
    for _ in range(_n("open_dark_night")):
        base = int(rng.integers(10, 36))
        img = np.full((H, W, 3), base, dtype=np.int16)
        img = np.clip(img + rng.integers(-6, 9, (H, W, 3)), 0, 255).astype(np.uint8)
        if rng.random() > 0.35:
            cv2.circle(img, (int(rng.integers(25, W - 25)), int(rng.integers(14, 52))), int(rng.integers(6, 12)), (180, 200, 220), -1)
            img = cv2.GaussianBlur(img, (9, 9), 0)
        if rng.random() < 0.55:
            _add_scene_cars(img, 76, rng, count_range=(1, 2))
            img = cv2.convertScaleAbs(img, alpha=0.55, beta=-6)
        attrs = {"category": "open_dark_night", "surface_condition": "Asphalt", "lighting_night_safety": "Dark / No Lighting", "water_drainage": "Needs Drainage Upgrade", "security_fencing": "Partial Fencing"}
        samples.append((img, attrs))

    # 3. Covered Indoor Well-Lit Clean Garages & Roofed Sheds (High Sanitation, High Lighting, High Rain Security)
    for _ in range(_n("covered_clean_garage")):
        floor_shade = int(rng.integers(92, 138))
        img = np.full((H, W, 3), (floor_shade, floor_shade + 3, floor_shade + 5), dtype=np.uint8)
        ceil_shade = int(rng.integers(40, 88))
        ceil_h = int(rng.integers(58, 76))
        img[:ceil_h, :] = (ceil_shade, ceil_shade + 2, ceil_shade + 4)
        # Roof structural beams & corrugated ceiling ribs
        cv2.line(img, (0, ceil_h), (W, ceil_h), (30, 32, 36), 3)
        for ry in range(10, ceil_h - 6, int(rng.integers(12, 20))):
            cv2.line(img, (0, ry), (W, ry), (max(15, ceil_shade - 14), max(15, ceil_shade - 12), max(15, ceil_shade - 10)), 1)
        # Vertical support pillars
        if rng.random() > 0.30:
            for px in (int(rng.integers(10, 26)), W - int(rng.integers(18, 34))):
                cv2.rectangle(img, (px, ceil_h), (px + 10, H - 18), (ceil_shade + 18, ceil_shade + 20, ceil_shade + 22), -1)
        # Ceiling LED lights
        for lx in range(int(rng.integers(18, 32)), W - 20, 46):
            cv2.rectangle(img, (lx, 20), (lx + 22, 29), (242, 248, 255), -1)
        for bx in range(int(rng.integers(22, 38)), W - 20, 44):
            cv2.line(img, (bx, ceil_h + 18), (bx, H - 8), (220, 220, 220), 2)
        if rng.random() < 0.78:
            _add_scene_cars(img, ceil_h + 8, rng, count_range=(1, 3))
        attrs = {"category": "covered_clean_garage", "surface_condition": "Paved Concrete", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Gated & Full Wall Fencing"}
        samples.append((img, attrs))

    # 4. Covered Dimly-Lit Indoor Garages / Carports (Clean Concrete, Dim Lighting, High Rain Security)
    for _ in range(_n("covered_dim_garage")):
        floor_shade = int(rng.integers(50, 76))
        img = np.full((H, W, 3), (floor_shade, floor_shade + 4, floor_shade + 8), dtype=np.uint8)
        ceil_h = int(rng.integers(58, 72))
        img[:ceil_h, :] = (22, 24, 28)
        cv2.line(img, (0, ceil_h), (W, ceil_h), (12, 14, 16), 3)
        for lx in range(int(rng.integers(20, 40)), W - 25, 60):
            cv2.rectangle(img, (lx, 40), (lx + 20, 47), (220, 226, 232), -1)
        for bx in range(28, W - 20, 50):
            cv2.line(img, (bx, ceil_h + 20), (bx, H - 10), (105, 105, 105), 2)
        if rng.random() < 0.78:
            _add_scene_cars(img, ceil_h + 10, rng, count_range=(1, 2))
            img = cv2.convertScaleAbs(img, alpha=0.88, beta=-2)
        attrs = {"category": "covered_dim_garage", "surface_condition": "Paved Concrete", "lighting_night_safety": "Dark / No Lighting", "water_drainage": "Adequate Drainage", "security_fencing": "Gated & Full Wall Fencing"}
        samples.append((img, attrs))

    # 5. Open-Air Clean Concrete Lot Under Clear Sky (High Sanitation, High Lighting, Open Rain Exposure)
    for _ in range(_n("open_paved_daylight")):
        con_val = int(rng.integers(126, 160))
        img = np.full((H, W, 3), (con_val, con_val + 2, con_val + 4), dtype=np.uint8)
        sky_b = int(rng.integers(205, 238))
        sky_h = int(rng.integers(44, 58))
        img[:sky_h, :] = (sky_b, int(sky_b * 0.78), int(sky_b * 0.52))
        noise = rng.integers(-6, 7, (H - sky_h, W, 3))
        img[sky_h:, :] = np.clip(img[sky_h:, :].astype(np.int16) + noise, 0, 255).astype(np.uint8)
        for bx in range(25, W - 20, 38):
            cv2.line(img, (bx, sky_h + 14), (bx, H - 8), (235, 235, 235), 2)
        if rng.random() < 0.72:
            _add_scene_cars(img, sky_h + 20, rng, count_range=(1, 3))
        attrs = {"category": "open_paved_daylight", "surface_condition": "Paved Concrete", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}
        samples.append((img, attrs))

    # 6. Rainy / Flooded Open Lot (Wet Puddles, Overcast Sky, Low Rain Security)
    for _ in range(_n("rainy_flooded_open")):
        img = np.zeros((H, W, 3), dtype=np.uint8)
        ov_sky = int(rng.integers(194, 228))
        sky_h = int(rng.integers(46, 58))
        img[:sky_h, :] = (ov_sky + 10, ov_sky + 5, ov_sky)
        asph = int(rng.integers(64, 90))
        ground = np.full((H - sky_h, W, 3), (asph + 4, asph + 2, asph), dtype=np.int16)
        ground = np.clip(ground + rng.integers(-8, 8, (H - sky_h, W, 3)), 0, 255).astype(np.uint8)
        # Flat wet bluish-grey puddles on darkened asphalt
        for _p in range(int(rng.integers(4, 8))):
            cx, cy = int(rng.integers(22, W - 22)), int(rng.integers(16, H - sky_h - 14))
            cv2.ellipse(ground, (cx, cy), (int(rng.integers(20, 44)), int(rng.integers(6, 12))), 0, 0, 360, (198, 204, 212), -1)
        img[sky_h:, :] = ground
        if rng.random() < 0.65:
            _add_scene_cars(img, sky_h + 22, rng, count_range=(1, 2))
        for _r in range(28):
            rx, ry = int(rng.integers(0, W - 6)), int(rng.integers(0, H - 15))
            cv2.line(img, (rx, ry), (rx - 3, ry + 11), (195, 205, 218), 1)
        attrs = {"category": "rainy_flooded_open", "surface_condition": "Asphalt", "lighting_night_safety": "Moderate Streetlight", "water_drainage": "Needs Drainage Upgrade", "security_fencing": "Partial Fencing"}
        samples.append((img, attrs))

    return samples


def _augment_image_batch(img_bgr: np.ndarray) -> List[np.ndarray]:
    """Creates realistic augmented variations of an uploaded land image for online fine-tuning."""
    h, w = img_bgr.shape[:2]
    variants = [
        img_bgr,
        cv2.flip(img_bgr, 1),
        cv2.convertScaleAbs(img_bgr, alpha=1.06, beta=5),
        cv2.convertScaleAbs(img_bgr, alpha=0.94, beta=-5),
    ]
    ch, cw = max(32, int(h * 0.88)), max(32, int(w * 0.88))
    y0, x0 = (h - ch) // 2, (w - cw) // 2
    crop = img_bgr[y0:y0 + ch, x0:x0 + cw]
    variants.append(crop)
    return variants


class LandManifestDataset(Dataset):
    """Streaming PyTorch Dataset loading persisted train / test splits from manifest records."""

    def __init__(self, root_dir: str, records: List[Dict[str, Any]], img_size: int = 128, sample_weights: Optional[List[float]] = None):
        self.root_dir = root_dir
        self.records = records
        self.img_size = img_size
        self.sample_weights = sample_weights

    def __len__(self) -> int:
        return len(self.records)

    def __getitem__(self, idx: int):
        rec = self.records[idx]
        img_path = os.path.join(self.root_dir, rec["file"])
        img = cv2.imread(img_path)
        if img is None:
            img = np.full((self.img_size, self.img_size, 3), 120, dtype=np.uint8)
        tensor = preprocess_for_net(img, size=self.img_size).squeeze(0)
        scores = torch.tensor([rec["scores"][s] / 100.0 for s in SECTIONS], dtype=torch.float32)
        classes = torch.tensor([rec["classes"][s] for s in SECTIONS], dtype=torch.long)
        if self.sample_weights is not None:
            w = torch.tensor(float(self.sample_weights[idx]), dtype=torch.float32)
            return tensor, scores, classes, w
        return tensor, scores, classes


def _random_aug_variants(img_bgr: np.ndarray, count: int, rng: np.random.Generator) -> List[np.ndarray]:
    """Creates diverse geometric + photometric variants from a real parking image."""
    h, w = img_bgr.shape[:2]
    out = []
    for _ in range(count):
        im = img_bgr.copy()
        if rng.random() > 0.5:
            im = cv2.flip(im, 1)
        scale = float(rng.uniform(0.75, 0.98))
        ch, cw = max(64, int(h * scale)), max(64, int(w * scale))
        y0 = int(rng.integers(0, max(1, h - ch + 1)))
        x0 = int(rng.integers(0, max(1, w - cw + 1)))
        im = im[y0:y0 + ch, x0:x0 + cw]
        alpha = float(rng.uniform(0.88, 1.14))
        beta = float(rng.uniform(-12, 12))
        im = cv2.convertScaleAbs(im, alpha=alpha, beta=beta)
        im = cv2.resize(im, (192, 192))
        out.append(im)
    return out


class Land4SectionEvaluator:
    """Singleton manager for training & running the MobileNetV2 4-Section Land Assessment Model."""

    _instance = None

    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = Land4SectionNet(pretrained=True).to(self.device)
        self.meta: Dict[str, Any] = {
            "total_images_trained": 0,
            "last_training_loss": None,
            "last_trained_at": None,
            "pretrained_samples": 0,
            "architecture": "MobileNetV2 + LayerNorm 4-Head CNN",
        }

        if os.path.exists(MODEL_WEIGHTS_PATH):
            try:
                state = torch.load(MODEL_WEIGHTS_PATH, map_location=self.device)
                self.model.load_state_dict(state)
                print("[Land4Section] Loaded fine-tuned MobileNetV2 4-section model weights.")
            except Exception as e:
                print(f"[Land4Section] Reinitializing weights (arch updated): {e}")

        if os.path.exists(MODEL_META_PATH):
            try:
                with open(MODEL_META_PATH, "r", encoding="utf-8") as f:
                    self.meta.update(json.load(f))
            except Exception:
                pass

        self.model.eval()

    @classmethod
    def get_instance(cls) -> "Land4SectionEvaluator":
        if cls._instance is None:
            cls._instance = Land4SectionEvaluator()
        return cls._instance

    def _save_state(self):
        torch.save(self.model.state_dict(), MODEL_WEIGHTS_PATH)
        with open(MODEL_META_PATH, "w", encoding="utf-8") as f:
            json.dump(self.meta, f, indent=2)

    def _stream_all_datasets(
        self,
        train_dir: str,
        test_dir: str,
    ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        """
        Streams 100% of ALL valid dataset samples (local lots, lighting_analysis, all carPark.mp4 frames,
        all ~161,800+ CNRPark+EXT full scenes & bay patches in archive.zip, plus diverse minority scenes
        for covered garages, mud/unpaved ground, and night lighting) straight to disk JPGs + manifest records
        using bounded-RAM chunks + multi-threaded OpenCV encoding/target extraction.
        """
        rng = np.random.default_rng(101)
        train_records: List[Dict[str, Any]] = []
        test_records: List[Dict[str, Any]] = []
        counters = {"train": 0, "test": 0}
        cat_counts: Dict[str, int] = {}

        def _worker_save_and_label(task):
            mode, payload, fpath, rel_path, base_attrs, check_dark, is_test = task
            if mode == "bytes":
                arr = np.frombuffer(payload, np.uint8)
                im = cv2.imdecode(arr, cv2.IMREAD_COLOR)
                if im is None:
                    return None
                if float(np.mean(im)) < 14.0:
                    return None
                im = cv2.resize(im, (192, 192))
            else:
                im = payload
                if im is None:
                    return None
                if im.shape[0] != 192 or im.shape[1] != 192:
                    im = cv2.resize(im, (192, 192))

            attrs = dict(base_attrs)
            if check_dark:
                med_luma = float(np.median(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)))
                if med_luma < 45.0:
                    attrs["category"] = "open_dark_night"
                    attrs["lighting_night_safety"] = "Dark / No Lighting"

            cv2.imwrite(fpath, im, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
            targets = extract_visual_targets(im, site_attrs=attrs)
            rec = {
                "file": rel_path,
                "attrs": attrs,
                "scores": targets["scores"],
                "classes": targets["classes"],
            }
            return (is_test, rec)

        def _submit_chunk(pool: ThreadPoolExecutor, tasks: List[Any]):
            if not tasks:
                return
            for out in pool.map(_worker_save_and_label, tasks):
                if out is None:
                    continue
                is_test, rec = out
                cat = rec["attrs"].get("category", "other")
                cat_counts[cat] = cat_counts.get(cat, 0) + 1
                if is_test:
                    test_records.append(rec)
                else:
                    train_records.append(rec)
            total_saved = len(train_records) + len(test_records)
            if total_saved > 0 and total_saved % 15000 < len(tasks):
                print(
                    f"[Land4Section] Streamed {len(train_records)} train + {len(test_records)} test samples..."
                )

        def _next_paths(is_test: bool, tag: str) -> Tuple[str, str]:
            split_name = "test" if is_test else "train"
            idx = counters[split_name]
            counters[split_name] += 1
            fname = f"{split_name}_{idx:06d}_{tag}.jpg"
            out_dir = test_dir if is_test else train_dir
            return os.path.join(out_dir, fname), os.path.join(split_name, fname)

        with ThreadPoolExecutor(max_workers=8) as pool:
            pending_tasks: List[Any] = []

            def _enqueue(task):
                pending_tasks.append(task)
                if len(pending_tasks) >= 512:
                    _submit_chunk(pool, pending_tasks)
                    pending_tasks.clear()

            # 1. Local high-res reference lots (covered, mud, bright daylight) -> 360 train + 24 test each
            real_labeled = [
                ("lot_day_1.jpg", {"category": "covered_clean_garage", "surface_condition": "Paved Concrete", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Gated & Full Wall Fencing"}),
                ("lot_day_2.jpg", {"category": "covered_clean_garage", "surface_condition": "Paved Concrete", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Gated & Full Wall Fencing"}),
                ("lot_bright_sun.jpg", {"category": "covered_dim_garage", "surface_condition": "Paved Concrete", "lighting_night_safety": "Dark / No Lighting", "water_drainage": "Adequate Drainage", "security_fencing": "Gated & Full Wall Fencing"}),
                ("lot_night_1.jpg", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Moderate Streetlight", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
                ("lot_empty_1.jpg", {"category": "open_muddy_unpaved", "surface_condition": "Unpaved / Mud Ground", "lighting_night_safety": "Dark / No Lighting", "water_drainage": "Needs Drainage Upgrade", "security_fencing": "Partial Fencing"}),
                ("lot_night_2.jpg", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
            ]
            for fname, attrs in real_labeled:
                p = os.path.join(DATASETS_DIR, fname)
                if os.path.exists(p):
                    im = cv2.imread(p)
                    if im is not None:
                        variants = _random_aug_variants(im, 384, rng)
                        if str(attrs.get("category", "")).startswith("covered_"):
                            for idx_v in range(len(variants)):
                                if idx_v % 2 == 1:
                                    _add_scene_cars(variants[idx_v], 88, rng, count_range=(1, 2))
                        for idx_v, v in enumerate(variants):
                            is_test = idx_v >= 360
                            fp, rp = _next_paths(is_test, attrs["category"])
                            _enqueue(("img", v, fp, rp, attrs, False, is_test))

            # 2. All 290 lighting_analysis frames (95% train / 5% test)
            for folder, l_attr, cat in (
                ("low_light", "Dark / No Lighting", "open_dark_night"),
                ("normal_light", "Bright Floodlights & CCTV", "open_paved_daylight"),
                ("overexposed", "Moderate Streetlight", "open_paved_daylight"),
            ):
                files = sorted(glob.glob(os.path.join(DATASETS_DIR, "lighting_analysis", folder, "*.jpg")))
                attrs = {"category": cat, "surface_condition": "Asphalt", "lighting_night_safety": l_attr, "water_drainage": "Adequate Drainage"}
                for idx_f, fp_src in enumerate(files):
                    im = cv2.imread(fp_src)
                    if im is not None:
                        is_test = (idx_f % 20 == 0)
                        fp, rp = _next_paths(is_test, f"la_{cat}")
                        _enqueue(("img", im, fp, rp, attrs, False, is_test))

            # 3. ALL frames in carPark.mp4 (95% train / 5% test)
            video_path = os.path.join(DATASETS_DIR, "carPark.mp4")
            if os.path.exists(video_path):
                cap = cv2.VideoCapture(video_path)
                fno = 0
                while True:
                    ret, frame = cap.read()
                    if not ret:
                        break
                    frame_r = cv2.resize(frame, (192, 192))
                    if fno % 3 == 0:
                        frame_r = cv2.convertScaleAbs(frame_r, alpha=0.45, beta=-10)
                        attrs = {"category": "open_dark_night", "surface_condition": "Asphalt", "lighting_night_safety": "Dark / No Lighting", "water_drainage": "Adequate Drainage"}
                    else:
                        attrs = {"category": "open_paved_daylight", "surface_condition": "Paved Concrete", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage"}
                    is_test = (fno % 20 == 0)
                    fp, rp = _next_paths(is_test, f"vid_{attrs['category']}")
                    _enqueue(("img", frame_r, fp, rp, attrs, False, is_test))
                    fno += 1
                cap.release()
                print(f"[Land4Section] Queued all {fno} carPark.mp4 surveillance frames.")

            # 4. ALL images inside archive.zip (CNR-EXT full 1000x750 + CNR-EXT patches + CNRPark patches)
            if os.path.exists(ARCHIVE_ZIP_PATH):
                print(f"[Land4Section] Streaming ALL datasets inside {os.path.basename(ARCHIVE_ZIP_PATH)}...")
                with zipfile.ZipFile(ARCHIVE_ZIP_PATH, "r") as zf:
                    names = zf.namelist()
                    full_imgs = [n for n in names if n.startswith("CNR-EXT_FULL_IMAGE_1000x750/FULL_IMAGE_1000x750/") and n.lower().endswith(".jpg")]
                    ext_patches = [n for n in names if n.startswith("CNR-EXT-Patches-150x150/PATCHES/") and n.lower().endswith(".jpg")]
                    cnr_patches = [n for n in names if n.startswith("CNRPark-Patches-150x150/") and n.lower().endswith(".jpg")]

                    cnr_sources = [
                        (sorted([n for n in full_imgs if "/SUNNY/" in n]), "cnr_sunny_full", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
                        (sorted([n for n in full_imgs if "/OVERCAST/" in n]), "cnr_overcast_full", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Moderate Streetlight", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
                        (sorted([n for n in full_imgs if "/RAINY/" in n]), "cnr_rainy_full", {"category": "rainy_flooded_open", "surface_condition": "Asphalt", "lighting_night_safety": "Moderate Streetlight", "water_drainage": "Needs Drainage Upgrade", "security_fencing": "Partial Fencing"}),
                        (sorted([n for n in ext_patches if "/SUNNY/" in n]), "cnr_sunny_patch", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
                        (sorted([n for n in ext_patches if "/OVERCAST/" in n]), "cnr_overcast_patch", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Moderate Streetlight", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
                        (sorted([n for n in ext_patches if "/RAINY/" in n]), "cnr_rainy_patch", {"category": "rainy_flooded_open", "surface_condition": "Asphalt", "lighting_night_safety": "Moderate Streetlight", "water_drainage": "Needs Drainage Upgrade", "security_fencing": "Partial Fencing"}),
                        (sorted(cnr_patches), "cnr_legacy_patch", {"category": "open_paved_daylight", "surface_condition": "Asphalt", "lighting_night_safety": "Bright Floodlights & CCTV", "water_drainage": "Adequate Drainage", "security_fencing": "Partial Fencing"}),
                    ]
                    for entry_list, tag, base_attrs in cnr_sources:
                        print(f"[Land4Section] Processing {tag}: {len(entry_list)} images...")
                        for idx_e, entry in enumerate(entry_list):
                            raw_bytes = zf.read(entry)
                            is_test = (idx_e % 20 == 0)
                            fp, rp = _next_paths(is_test, tag)
                            _enqueue(("bytes", raw_bytes, fp, rp, base_attrs, True, is_test))

            # 5. Stream diverse covered garage, muddy unpaved, and night lots so minority classes remain crisp
            minority_plan_train = {
                "covered_clean_garage": 4000,
                "covered_dim_garage": 4000,
                "open_muddy_unpaved": 4000,
                "open_dark_night": 2500,
                "open_paved_daylight": 0,
                "rainy_flooded_open": 0,
            }
            minority_plan_test = {
                "covered_clean_garage": 250,
                "covered_dim_garage": 250,
                "open_muddy_unpaved": 250,
                "open_dark_night": 150,
                "open_paved_daylight": 0,
                "rainy_flooded_open": 0,
            }
            for is_test, plan, seed in ((False, minority_plan_train, 42), (True, minority_plan_test, 2026)):
                rng_syn = np.random.default_rng(seed)
                remaining = dict(plan)
                while sum(remaining.values()) > 0:
                    batch_map = {k: min(250, v) for k, v in remaining.items()}
                    for k in remaining:
                        remaining[k] -= batch_map[k]
                    syn_chunk = _generate_balanced_synthetic_lots(rng_syn, per_cat_counts=batch_map)
                    for im, attrs in syn_chunk:
                        fp, rp = _next_paths(is_test, f"syn_{attrs['category']}")
                        _enqueue(("img", im, fp, rp, attrs, False, is_test))

            _submit_chunk(pool, pending_tasks)
            pending_tasks.clear()

        rng.shuffle(train_records)
        rng.shuffle(test_records)
        print(f"[Land4Section] Category distribution across streamed dataset: {cat_counts}")
        return train_records, test_records

    def build_and_save_dataset(self, force_rebuild: bool = False) -> Dict[str, Any]:
        """
        Builds and persists the full multi-dataset training & testing splits under
        backend/ml_pipeline/datasets/land_4section/ (train/ and test/) with manifest.json.
        Streams every valid sample across archive.zip (~161,827 images), local footage, and covered/mud scenes.
        """
        train_dir = os.path.join(LAND_DATASET_DIR, "train")
        test_dir = os.path.join(LAND_DATASET_DIR, "test")

        if not force_rebuild and os.path.exists(LAND_MANIFEST_PATH):
            try:
                with open(LAND_MANIFEST_PATH, "r", encoding="utf-8") as f:
                    manifest = json.load(f)
                if (
                    manifest.get("full_dataset_version") == 2
                    and manifest.get("train_count", 0) > 100000
                    and manifest.get("train_count") == len(manifest.get("train", []))
                    and manifest.get("test_count") == len(manifest.get("test", []))
                    and os.path.exists(os.path.join(LAND_DATASET_DIR, manifest["train"][0]["file"]))
                ):
                    return manifest
            except Exception:
                pass

        import shutil
        for old_sub in ("train", "val", "test"):
            old_p = os.path.join(LAND_DATASET_DIR, old_sub)
            if os.path.exists(old_p):
                shutil.rmtree(old_p)

        os.makedirs(train_dir, exist_ok=True)
        os.makedirs(test_dir, exist_ok=True)

        print("[Land4Section] Building FULL multi-source dataset (all samples, zero 10k cap)...")
        train_records, test_records = self._stream_all_datasets(train_dir, test_dir)

        cat_counts_train: Dict[str, int] = {}
        for r in train_records:
            c = r.get("attrs", {}).get("category", "other")
            cat_counts_train[c] = cat_counts_train.get(c, 0) + 1

        manifest = {
            "full_dataset_version": 2,
            "train_count": len(train_records),
            "test_count": len(test_records),
            "total_count": len(train_records) + len(test_records),
            "train_category_counts": cat_counts_train,
            "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "train": train_records,
            "test": test_records,
        }
        with open(LAND_MANIFEST_PATH, "w", encoding="utf-8") as f:
            json.dump(manifest, f)

        print(
            f"[Land4Section] Full dataset ready: {manifest['train_count']} training images, "
            f"{manifest['test_count']} testing images at {LAND_DATASET_DIR}"
        )
        return manifest

    def train_base_model(self, epochs: int = 4, force_rebuild_dataset: bool = False) -> Dict[str, Any]:
        """Fine-tunes MobileNetV2 + 4-section heads on ALL dataset samples and evaluates on full held-out test split."""
        t0 = time.time()
        manifest = self.build_and_save_dataset(force_rebuild=force_rebuild_dataset)

        train_records = manifest["train"]
        test_records = manifest["test"]

        # Smooth inverse-sqrt category weights so 100% of real samples train cleanly while minority scenes stay sharp
        cat_counts: Dict[str, int] = {}
        for r in train_records:
            c = r.get("attrs", {}).get("category", "open_paved_daylight")
            cat_counts[c] = cat_counts.get(c, 0) + 1
        counts_sorted = sorted(cat_counts.values())
        ref_count = counts_sorted[len(counts_sorted) // 2] if counts_sorted else 1
        cat_weights = {
            c: float(np.clip((ref_count / max(1, cnt)) ** 0.5, 0.65, 4.0))
            for c, cnt in cat_counts.items()
        }
        raw_weights = [cat_weights.get(r.get("attrs", {}).get("category", "open_paved_daylight"), 1.0) for r in train_records]
        mean_w = float(np.mean(raw_weights)) if raw_weights else 1.0
        sample_weights = [w / max(1e-6, mean_w) for w in raw_weights]

        train_ds = LandManifestDataset(LAND_DATASET_DIR, train_records, img_size=128, sample_weights=sample_weights)
        test_ds = LandManifestDataset(LAND_DATASET_DIR, test_records, img_size=128)
        train_loader = DataLoader(train_ds, batch_size=64, shuffle=True, num_workers=0)
        test_loader = DataLoader(test_ds, batch_size=64, shuffle=False, num_workers=0)

        for param in self.model.features.parameters():
            param.requires_grad = False
        for param in self.model.features[-2:].parameters():
            param.requires_grad = True
        for param in self.model.shared_proj.parameters():
            param.requires_grad = True
        for param in self.model.heads.parameters():
            param.requires_grad = True

        self.model.features.eval()
        self.model.shared_proj.train()
        self.model.heads.train()

        mse_fn = nn.SmoothL1Loss(reduction="none")
        ce_fn = nn.CrossEntropyLoss(reduction="none")
        trainable_params = [p for p in self.model.parameters() if p.requires_grad]
        optimizer = optim.AdamW(trainable_params, lr=0.0012, weight_decay=1e-4)
        scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

        n_train = len(train_ds)
        n_test = len(test_ds)
        total_batches = max(1, len(train_loader))
        epoch_losses = []

        for ep in range(epochs):
            ep_t0 = time.time()
            ep_loss = 0.0
            steps = 0
            for batch in train_loader:
                bx, b_scores, b_cls, b_w = batch
                bx = bx.to(self.device)
                b_scores = b_scores.to(self.device)
                b_cls = b_cls.to(self.device)
                b_w = b_w.to(self.device)
                optimizer.zero_grad()
                preds = self.model(bx)
                loss = torch.tensor(0.0, device=self.device)
                for s_idx, s in enumerate(SECTIONS):
                    s_mse = mse_fn(preds[s]["score"], b_scores[:, s_idx]) * b_w
                    s_ce = ce_fn(preds[s]["cls"], b_cls[:, s_idx]) * b_w
                    loss = loss + 3.0 * s_mse.mean() + 0.30 * s_ce.mean()
                loss.backward()
                optimizer.step()
                ep_loss += float(loss.item())
                steps += 1
                if steps % 500 == 0:
                    print(
                        f"  [Epoch {ep + 1}/{epochs}] step {steps}/{total_batches} "
                        f"| avg_loss={ep_loss / steps:.4f} ({time.time() - ep_t0:.1f}s)"
                    )
            scheduler.step()
            avg_l = ep_loss / max(1, steps)
            epoch_losses.append(round(avg_l, 4))
            print(f"[Land4Section] Epoch {ep + 1}/{epochs} ({n_train} train imgs) - Loss: {avg_l:.4f} ({time.time() - ep_t0:.1f}s)")

            # Checkpoint at the end of every epoch
            self.meta["pretrained_samples"] = n_train
            self.meta["test_samples"] = n_test
            self.meta["total_images_trained"] = n_train
            self.meta["last_training_loss"] = epoch_losses[-1]
            self.meta["last_trained_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            self._save_state()

        self.model.eval()

        abs_errs = {s: [] for s in SECTIONS}
        cls_correct = {s: 0 for s in SECTIONS}
        cls_total = 0

        with torch.no_grad():
            for bx, b_scores, b_cls in test_loader:
                bx = bx.to(self.device)
                b_scores = b_scores.to(self.device)
                b_cls = b_cls.to(self.device)
                preds = self.model(bx)
                cls_total += bx.size(0)
                for s_idx, s in enumerate(SECTIONS):
                    err = torch.abs(preds[s]["score"] * 100.0 - b_scores[:, s_idx] * 100.0)
                    abs_errs[s].append(err.cpu())
                    pred_c = torch.argmax(preds[s]["cls"], dim=1)
                    cls_correct[s] += int((pred_c == b_cls[:, s_idx]).sum().item())

        test_mae_per_sec = {
            s: round(float(torch.cat(abs_errs[s]).mean().item()), 2)
            for s in SECTIONS
        }
        test_acc_per_sec = {
            s: round((cls_correct[s] / max(1, cls_total)) * 100.0, 2)
            for s in SECTIONS
        }

        self.meta["pretrained_samples"] = n_train
        self.meta["test_samples"] = n_test
        self.meta["total_images_trained"] = n_train
        self.meta["last_training_loss"] = epoch_losses[-1]
        self.meta["test_mae_per_section"] = test_mae_per_sec
        self.meta["test_acc_per_section"] = test_acc_per_sec
        self.meta["train_category_counts"] = cat_counts
        self.meta["last_trained_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        self.meta["architecture"] = "MobileNetV2 + LayerNorm 4-Head CNN"
        self._save_state()

        return {
            "status": "trained",
            "train_samples": n_train,
            "test_samples": n_test,
            "epochs": epochs,
            "epoch_losses": epoch_losses,
            "test_mae_per_section": test_mae_per_sec,
            "test_acc_per_section": test_acc_per_sec,
            "elapsed_sec": round(time.time() - t0, 2),
            "dataset_dir": LAND_DATASET_DIR,
            "weights_path": MODEL_WEIGHTS_PATH,
        }

    def train_on_uploaded_image(
        self,
        img_input: Any,
        site_attrs: Optional[Dict[str, Any]] = None,
        epochs: int = 4,
    ) -> Dict[str, Any]:
        """
        Safely fine-tunes ONLY the LayerNorm projection & 4-section heads on the uploaded image
        combined with a balanced replay mini-batch (with MobileNetV2 features frozen in eval mode),
        preventing BatchNorm drift and catastrophic forgetting.
        """
        t0 = time.time()
        img_bgr, decoded_ok = decode_image_input(img_input)
        variants = _augment_image_batch(img_bgr)
        targets = extract_visual_targets(img_bgr, site_attrs=site_attrs)

        batch_tensors = [preprocess_for_net(v).squeeze(0) for v in variants]
        batch_scores = {s: [targets["scores"][s] / 100.0] * len(variants) for s in SECTIONS}
        batch_classes = {s: [targets["classes"][s]] * len(variants) for s in SECTIONS}

        # Balanced replay batch from synthetic & real conditions to preserve full dynamic range
        rng = np.random.default_rng()
        replay_pool = _generate_balanced_synthetic_lots(rng, per_class=2)
        for r_img, r_attrs in random.sample(replay_pool, min(6, len(replay_pool))):
            r_targets = extract_visual_targets(r_img, site_attrs=r_attrs)
            batch_tensors.append(preprocess_for_net(r_img).squeeze(0))
            for s in SECTIONS:
                batch_scores[s].append(r_targets["scores"][s] / 100.0)
                batch_classes[s].append(r_targets["classes"][s])

        X = torch.stack(batch_tensors).to(self.device)
        Y_scores = {s: torch.tensor(v, dtype=torch.float32, device=self.device) for s, v in batch_scores.items()}
        Y_cls = {s: torch.tensor(v, dtype=torch.long, device=self.device) for s, v in batch_classes.items()}

        # Freeze MobileNetV2 backbone completely during online single-image adaptation
        self.model.features.eval()
        for p in self.model.features.parameters():
            p.requires_grad = False
        self.model.shared_proj.train()
        self.model.heads.train()

        head_params = list(self.model.shared_proj.parameters()) + list(self.model.heads.parameters())
        mse_fn = nn.SmoothL1Loss()
        ce_fn = nn.CrossEntropyLoss()
        optimizer = optim.AdamW(head_params, lr=0.0008, weight_decay=1e-4)

        loss_history = []
        epochs = max(2, min(8, int(epochs)))

        for _ in range(epochs):
            optimizer.zero_grad()
            preds = self.model(X)
            loss = torch.tensor(0.0, device=self.device)
            for s in SECTIONS:
                loss = loss + 3.0 * mse_fn(preds[s]["score"], Y_scores[s]) + 0.25 * ce_fn(preds[s]["cls"], Y_cls[s])
            loss.backward()
            optimizer.step()
            loss_history.append(round(float(loss.item()), 4))

        self.model.eval()
        self.meta["total_images_trained"] = int(self.meta.get("total_images_trained", 0)) + 1
        self.meta["last_training_loss"] = loss_history[-1]
        self.meta["last_trained_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        self._save_state()

        elapsed_ms = int((time.time() - t0) * 1000)
        return {
            "status": "trained_on_upload",
            "decoded_uploaded_image": decoded_ok,
            "epochs_run": epochs,
            "augmented_views": len(variants),
            "replay_samples": len(batch_tensors) - len(variants),
            "initial_loss": loss_history[0],
            "final_loss": loss_history[-1],
            "loss_history": loss_history,
            "training_time_ms": elapsed_ms,
            "total_images_trained": self.meta["total_images_trained"],
            "model_checkpoint": "land_4section_model.pth",
        }

    def predict_four_sections(
        self,
        img_input: Any,
        site_attrs: Optional[Dict[str, Any]] = None,
        vision_eval: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Runs the fine-tuned MobileNetV2 4-section model on the uploaded image and builds structured output
        across:
          1. Sanitation
          2. Lighting
          3. Security from Rain
          4. Other
        """
        site_attrs = site_attrs or {}
        img_bgr, _ = decode_image_input(img_input)
        visual_targets = extract_visual_targets(img_bgr, site_attrs=site_attrs)
        telemetry = visual_targets["visual_telemetry"]

        x = preprocess_for_net(img_bgr).to(self.device)
        self.model.eval()
        with torch.no_grad():
            preds = self.model(x)

        nn_scores = {}
        nn_confidences = {}
        for s in SECTIONS:
            raw_score = float(preds[s]["score"].item()) * 100.0
            probs = torch.softmax(preds[s]["cls"], dim=1).cpu().numpy()[0]
            nn_scores[s] = raw_score
            nn_confidences[s] = round(float(np.max(probs)) * 100.0, 1)

        # Blend fine-tuned neural predictions with verified visual targets & explicit site attributes
        has_site_attrs = any(bool(site_attrs.get(k)) for k in (
            "surface_condition", "water_drainage", "lighting_night_safety",
            "road_access_width", "hill_slope_angle", "security_fencing"
        ))
        nn_w = 0.50 if not has_site_attrs else 0.45
        vt_w = 1.0 - nn_w

        san_score = int(round(np.clip(nn_scores["sanitation"] * nn_w + visual_targets["scores"]["sanitation"] * vt_w, 28, 97)))
        lit_score = int(round(np.clip(nn_scores["lighting"] * nn_w + visual_targets["scores"]["lighting"] * vt_w, 25, 97)))
        rain_score = int(round(np.clip(nn_scores["security_from_rain"] * nn_w + visual_targets["scores"]["security_from_rain"] * vt_w, 26, 96)))
        oth_score = int(round(np.clip(nn_scores["other"] * nn_w + visual_targets["scores"]["other"] * vt_w, 32, 97)))

        # Detect attributes directly from image whenever not explicitly supplied
        if site_attrs.get("surface_condition"):
            surface = str(site_attrs["surface_condition"])
        elif telemetry["mud_debris_pct"] > 14.0 or san_score < 52:
            surface = "Unpaved / Mud Ground"
        elif telemetry["mud_debris_pct"] > 6.5 or telemetry["paved_uniform_pct"] < 30.0:
            surface = "Compacted Gravel"
        elif telemetry["median_luminance"] >= 75 and telemetry["paved_uniform_pct"] >= 45.0:
            surface = "Paved Concrete"
        else:
            surface = "Asphalt"

        if site_attrs.get("lighting_night_safety"):
            lighting_attr = str(site_attrs["lighting_night_safety"])
        elif lit_score >= 76:
            lighting_attr = "Bright Floodlights / Daylight"
        elif lit_score >= 54:
            lighting_attr = "Moderate Streetlight"
        else:
            lighting_attr = "Dark / No Lighting"

        if site_attrs.get("water_drainage"):
            drainage = str(site_attrs["water_drainage"])
        elif telemetry["is_indoor_covered"]:
            drainage = "Covered / Protected Drainage"
        elif telemetry["puddle_glint_pct"] > 7.0 or telemetry["mud_debris_pct"] > 12.0 or rain_score < 56:
            drainage = "Needs Drainage Upgrade"
        else:
            drainage = "Adequate Drainage"

        if site_attrs.get("road_access_width"):
            road = str(site_attrs["road_access_width"])
        elif oth_score >= 76 or telemetry["structural_lines_detected"] >= 45:
            road = "Double Lane (> 16 ft)"
        elif oth_score >= 56 or telemetry["structural_lines_detected"] >= 18:
            road = "Single Lane Hill Road (10-15 ft)"
        else:
            road = "Narrow Alley (< 10 ft)"

        slope = str(site_attrs.get("hill_slope_angle") or "Gentle (0-10 deg)")

        if site_attrs.get("security_fencing"):
            fencing = str(site_attrs["security_fencing"])
        elif telemetry["is_indoor_covered"] or telemetry["structural_lines_detected"] >= 55:
            fencing = "Gated & Full Wall Fencing"
        elif telemetry["structural_lines_detected"] >= 20 or oth_score >= 62:
            fencing = "Partial Fencing"
        else:
            fencing = "Open Boundary"

        # --- Section 1: Sanitation ---
        san_status = "Clean & Hygienic" if san_score >= 76 else ("Moderate Cleanliness" if san_score >= 56 else "Poor / Needs Cleaning")
        san_recs = []
        if telemetry["mud_debris_pct"] > 12 or "Unpaved" in surface or "Gravel" in surface:
            san_recs.append("Pave loose mud/gravel patches with concrete or interlocking blocks to prevent tracked dirt.")
        if san_score < 80:
            san_recs.append("Place covered dry/wet waste bins and schedule daily sweeping before peak hours.")
        if not san_recs:
            san_recs.append("Maintain weekly pressure-washing and oil-drip tray checks for parked bays.")

        sanitation_section = {
            "key": "sanitation",
            "title": "Sanitation",
            "score": san_score,
            "confidence": nn_confidences["sanitation"],
            "status": san_status,
            "summary": (
                f"Floor smoothness is {telemetry['paved_uniform_pct']}% with {telemetry['mud_debris_pct']}% rough mud/organic debris "
                f"detected on {surface}."
            ),
            "metrics": [
                {"label": "Paved Cleanliness", "value": f"{telemetry['paved_uniform_pct']}%"},
                {"label": "Mud / Debris Risk", "value": f"{telemetry['mud_debris_pct']}%"},
                {"label": "Surface Type", "value": surface},
            ],
            "recommendations": san_recs,
        }

        # --- Section 2: Lighting ---
        if lit_score >= 76:
            light_cat = "Optimal Daylight / Bright LEDs"
            lit_status = "Optimal Illumination"
        elif lit_score >= 56:
            light_cat = "Moderate / Dim Interior"
            lit_status = "Moderate Visibility"
        else:
            light_cat = "Low Light / Dark Shadows"
            lit_status = "Dim / Low Light Risk"

        lit_recs = []
        if lit_score < 78 or "Dark" in lighting_attr or "Moderate" in lighting_attr:
            lit_recs.append("Install 2x 50W solar LED motion-triggered floodlights covering entry/exit and bay corners.")
        if telemetry["glare_pct"] > 10:
            lit_recs.append("Add angled diffusers or overhead shade mesh to reduce harsh glare on license plates.")
        if not lit_recs:
            lit_recs.append("Lighting level is well balanced; add backup battery inverter for uninterrupted night visibility.")

        lighting_section = {
            "key": "lighting",
            "title": "Lighting",
            "score": lit_score,
            "confidence": nn_confidences["lighting"],
            "status": lit_status,
            "summary": (
                f"Detected {light_cat} (median brightness {telemetry['median_luminance']}/255, dark shadow {telemetry['dark_shadow_pct']}%). "
                f"Reported setup: {lighting_attr}."
            ),
            "metrics": [
                {"label": "Median Brightness", "value": f"{telemetry['median_luminance']} / 255"},
                {"label": "Dark Shadow Ratio", "value": f"{telemetry['dark_shadow_pct']}%"},
                {"label": "Glare Level", "value": f"{telemetry['glare_pct']}%"},
            ],
            "recommendations": lit_recs,
        }

        # --- Section 3: Security from Rain ---
        rain_status = "Monsoon Protected" if rain_score >= 76 else ("Partial Rain Protection" if rain_score >= 56 else "Exposed / Flood Risk")
        rain_recs = []
        if not telemetry["is_indoor_covered"] and (telemetry["sky_exposure_pct"] > 20 or rain_score < 75):
            rain_recs.append("Install a corrugated roof canopy or tensile shed to shield parked vehicles from heavy rain.")
        if "Needs" in drainage or telemetry["puddle_glint_pct"] > 8:
            rain_recs.append("Construct reinforced perimeter U-drains and sloped runoff channels to avoid monsoon waterlogging.")
        if "Unpaved" in surface or "Gravel" in surface:
            rain_recs.append("Add grooved concrete or anti-skid paver tiles so vehicles maintain traction during wet hill rains.")
        if not rain_recs:
            rain_recs.append("Clear storm drain grates monthly before peak monsoon showers.")

        shelter_label = "Covered / Roofed" if telemetry["is_indoor_covered"] else "Open-Air / Uncovered"
        security_from_rain_section = {
            "key": "security_from_rain",
            "title": "Security from Rain",
            "score": rain_score,
            "confidence": nn_confidences["security_from_rain"],
            "status": rain_status,
            "summary": (
                f"Structure classified as {shelter_label} (cover {telemetry['canopy_cover_pct']}%, sky exposure {telemetry['sky_exposure_pct']}%, "
                f"water glint {telemetry['puddle_glint_pct']}%). Drainage: {drainage}."
            ),
            "metrics": [
                {"label": "Shelter Type", "value": shelter_label},
                {"label": "Overhead Cover", "value": f"{telemetry['canopy_cover_pct']}%"},
                {"label": "Drainage Status", "value": drainage},
            ],
            "recommendations": rain_recs,
        }

        # --- Section 4: Other (Accessibility, Perimeter Security & Layout) ---
        oth_status = "Commercial Ready" if oth_score >= 76 else ("Standard / Minor Upgrades" if oth_score >= 56 else "Needs Structural Upgrades")
        oth_recs = []
        if "Single" in road or "Narrow" in road:
            oth_recs.append("Mount an entrance convex traffic mirror and entry/exit signposts for safe hill-road turning.")
        if "Open" in fencing or "Partial" in fencing:
            oth_recs.append("Upgrade perimeter fencing with a lockable entry gate and 24/7 night-vision IP CCTV camera.")
        if "Moderate" in slope or "Steep" in slope:
            oth_recs.append("Install heavy-duty rubberized wheel stoppers and warning bollards on inclined parking bays.")
        if not oth_recs:
            oth_recs.append("Paint crisp reflective bay markings and add QR-based entry signage for driver self-check-in.")

        other_section = {
            "key": "other",
            "title": "Other",
            "score": oth_score,
            "confidence": nn_confidences["other"],
            "status": oth_status,
            "summary": (
                f"Detected {telemetry['structural_lines_detected']} structural edge lines. "
                f"Road: {road} | Slope: {slope} | Perimeter: {fencing}."
            ),
            "metrics": [
                {"label": "Road Access", "value": road.split("(")[0].strip()},
                {"label": "Terrain Slope", "value": slope.split("(")[0].strip()},
                {"label": "Security Fencing", "value": fencing},
            ],
            "recommendations": oth_recs,
        }

        return {
            "sanitation": sanitation_section,
            "lighting": lighting_section,
            "security_from_rain": security_from_rain_section,
            "other": other_section,
            "detected_attributes": {
                "surface_condition": surface,
                "lighting_night_safety": lighting_attr,
                "water_drainage": drainage,
                "road_access_width": road,
                "hill_slope_angle": slope,
                "security_fencing": fencing,
            },
            "model_metadata": {
                "model_name": "MobileNetV2 + LayerNorm 4-Section CNN",
                "pretrained_samples": self.meta.get("pretrained_samples", 10000),
                "test_samples": self.meta.get("test_samples", 400),
                "total_images_trained": self.meta.get("total_images_trained", 0),
                "test_mae_per_section": self.meta.get("test_mae_per_section"),
                "test_acc_per_section": self.meta.get("test_acc_per_section"),
                "last_training_loss": self.meta.get("last_training_loss"),
                "last_trained_at": self.meta.get("last_trained_at"),
            },
        }


if __name__ == "__main__":
    evaluator = Land4SectionEvaluator.get_instance()
    report = evaluator.train_base_model(epochs=4, force_rebuild_dataset=True)
    print("Trained full dataset model:", report)
