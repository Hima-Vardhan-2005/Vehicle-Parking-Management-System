import os
import sys
import shutil
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import cv2
import numpy as np

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
DATASETS_DIR = os.path.join(BASE_DIR, "datasets")
os.makedirs(MODELS_DIR, exist_ok=True)

# ---------------------------------------------
# 1. U-Net Architecture
# ---------------------------------------------
class DoubleConv(nn.Module):
    def __init__(self, in_ch, out_ch):
        super().__init__()
        self.conv = nn.Sequential(
            nn.Conv2d(in_ch, out_ch, 3, padding=1),
            nn.BatchNorm2d(out_ch),
            nn.ReLU(inplace=True),
            nn.Conv2d(out_ch, out_ch, 3, padding=1),
            nn.BatchNorm2d(out_ch),
            nn.ReLU(inplace=True)
        )
    def forward(self, x):
        return self.conv(x)

class UNetParking(nn.Module):
    def __init__(self, in_channels=3, out_channels=1):
        super().__init__()
        self.down1 = DoubleConv(in_channels, 32)
        self.pool1 = nn.MaxPool2d(2)
        self.down2 = DoubleConv(32, 64)
        self.pool2 = nn.MaxPool2d(2)
        self.down3 = DoubleConv(64, 128)
        self.pool3 = nn.MaxPool2d(2)
        
        self.bottleneck = DoubleConv(128, 256)
        
        self.up3 = nn.ConvTranspose2d(256, 128, 2, stride=2)
        self.conv_up3 = DoubleConv(256, 128)
        self.up2 = nn.ConvTranspose2d(128, 64, 2, stride=2)
        self.conv_up2 = DoubleConv(128, 64)
        self.up1 = nn.ConvTranspose2d(64, 32, 2, stride=2)
        self.conv_up1 = DoubleConv(64, 32)
        
        self.out_conv = nn.Conv2d(32, out_channels, 1)

    def forward(self, x):
        d1 = self.down1(x)
        p1 = self.pool1(d1)
        d2 = self.down2(p1)
        p2 = self.pool2(d2)
        d3 = self.down3(p2)
        p3 = self.pool3(d3)
        b = self.bottleneck(p3)
        u3 = self.up3(b)
        c3 = self.conv_up3(torch.cat([u3, d3], dim=1))
        u2 = self.up2(c3)
        c2 = self.conv_up2(torch.cat([u2, d2], dim=1))
        u1 = self.up1(c2)
        c1 = self.conv_up1(torch.cat([u1, d1], dim=1))
        return self.out_conv(c1)

class UNetDataset(Dataset):
    def __init__(self, img_dir, mask_dir, size=(256, 256)):
        self.img_dir = img_dir
        self.mask_dir = mask_dir
        self.size = size
        self.filenames = [f for f in os.listdir(img_dir) if f.endswith(('.jpg', '.png'))]

    def __len__(self):
        return len(self.filenames)

    def __getitem__(self, idx):
        name = self.filenames[idx]
        img_p = os.path.join(self.img_dir, name)
        mask_name = os.path.splitext(name)[0] + ".png"
        mask_p = os.path.join(self.mask_dir, mask_name)

        img = cv2.imread(img_p)
        if img is None:
            img = np.zeros((self.size[1], self.size[0], 3), dtype=np.uint8)
        else:
            img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            img = cv2.resize(img, self.size)
        img = img.astype(np.float32) / 255.0
        img = np.transpose(img, (2, 0, 1))

        if os.path.exists(mask_p):
            mask = cv2.imread(mask_p, cv2.IMREAD_GRAYSCALE)
            mask = cv2.resize(mask, self.size)
            mask = (mask > 127).astype(np.float32)
        else:
            mask = np.zeros(self.size, dtype=np.float32)
        mask = np.expand_dims(mask, axis=0)

        return torch.tensor(img, dtype=torch.float32), torch.tensor(mask, dtype=torch.float32)

# ---------------------------------------------
# 2. Lighting Analysis Classifier
# ---------------------------------------------
class LightingClassifier(nn.Module):
    def __init__(self, num_classes=3):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(16),
            nn.ReLU(inplace=True),
            nn.Conv2d(16, 32, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.Conv2d(32, 64, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.AdaptiveAvgPool2d((1, 1))
        )
        self.classifier = nn.Sequential(
            nn.Linear(64, 32),
            nn.ReLU(inplace=True),
            nn.Linear(32, num_classes)
        )

    def forward(self, x):
        f = self.features(x)
        f = torch.flatten(f, 1)
        return self.classifier(f)

class LightingDataset(Dataset):
    def __init__(self, root_dir, size=(128, 128)):
        self.size = size
        self.samples = []
        class_map = {"low_light": 0, "normal_light": 1, "overexposed": 2}
        for cname, cid in class_map.items():
            cdir = os.path.join(root_dir, cname)
            if os.path.exists(cdir):
                for fname in os.listdir(cdir):
                    if fname.endswith(('.jpg', '.png')):
                        self.samples.append((os.path.join(cdir, fname), cid))

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        path, label = self.samples[idx]
        img = cv2.imread(path)
        if img is None:
            img = np.zeros((self.size[1], self.size[0], 3), dtype=np.uint8)
        else:
            img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            img = cv2.resize(img, self.size)
        img = img.astype(np.float32) / 255.0
        img = np.transpose(img, (2, 0, 1))
        return torch.tensor(img, dtype=torch.float32), torch.tensor(label, dtype=torch.long)

def train_unet():
    print("\n[Stage 1/2] Training U-Net on Expanded Real Surveillance Dataset (290 frames, ~20,000 slots)...")
    unet_data_dir = os.path.join(DATASETS_DIR, "unet_segmentation")
    train_ds = UNetDataset(
        img_dir=os.path.join(unet_data_dir, "images", "train"),
        mask_dir=os.path.join(unet_data_dir, "masks", "train")
    )
    val_ds = UNetDataset(
        img_dir=os.path.join(unet_data_dir, "images", "val"),
        mask_dir=os.path.join(unet_data_dir, "masks", "val")
    )
    train_loader = DataLoader(train_ds, batch_size=8, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=8, shuffle=False)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Device for U-Net: {device} | Total Training Samples: {len(train_ds)} | Val Samples: {len(val_ds)}")

    model = UNetParking(in_channels=3, out_channels=1).to(device)
    criterion = nn.BCEWithLogitsLoss()
    optimizer = optim.Adam(model.parameters(), lr=0.001)

    epochs = 4
    for ep in range(epochs):
        model.train()
        train_loss = 0.0
        for imgs, masks in train_loader:
            imgs, masks = imgs.to(device), masks.to(device)
            optimizer.zero_grad()
            preds = model(imgs)
            loss = criterion(preds, masks)
            loss.backward()
            optimizer.step()
            train_loss += loss.item()

        model.eval()
        val_loss = 0.0
        with torch.no_grad():
            for imgs, masks in val_loader:
                imgs, masks = imgs.to(device), masks.to(device)
                preds = model(imgs)
                val_loss += criterion(preds, masks).item()

        print(f" - Epoch {ep+1}/{epochs} | Train Loss: {train_loss/len(train_loader):.4f} | Val Loss: {val_loss/max(1, len(val_loader)):.4f}")

    unet_save_path = os.path.join(MODELS_DIR, "unet_parking.pth")
    torch.save(model.state_dict(), unet_save_path)
    print(f"[Done] U-Net model saved at {unet_save_path}")

def train_lighting():
    print("\n[Stage 2/2] Training Lighting & Safety Classifier on Expanded Dataset (290 images)...")
    light_dir = os.path.join(DATASETS_DIR, "lighting_analysis")
    train_ds = LightingDataset(root_dir=light_dir)
    loader = DataLoader(train_ds, batch_size=8, shuffle=True)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Device for Lighting Model: {device} | Total Samples: {len(train_ds)}")

    model = LightingClassifier(num_classes=3).to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=0.001)

    epochs = 6
    for ep in range(epochs):
        model.train()
        total_loss = 0.0
        correct = 0
        total = 0
        for imgs, labels in loader:
            imgs, labels = imgs.to(device), labels.to(device)
            optimizer.zero_grad()
            preds = model(imgs)
            loss = criterion(preds, labels)
            loss.backward()
            optimizer.step()
            total_loss += loss.item()
            _, pred_cls = torch.max(preds, 1)
            correct += (pred_cls == labels).sum().item()
            total += labels.size(0)

        acc = (correct / max(1, total)) * 100
        print(f" - Epoch {ep+1}/{epochs} | Loss: {total_loss/len(loader):.4f} | Accuracy: {acc:.1f}%")

    lighting_save_path = os.path.join(MODELS_DIR, "lighting_classifier.pth")
    torch.save(model.state_dict(), lighting_save_path)
    print(f"[Done] Lighting Classifier saved at {lighting_save_path}")

if __name__ == "__main__":
    print("[Full Scale Retraining Pipeline] Starting training on expanded datasets...")
    train_unet()
    train_lighting()
    print("\nRetraining completed successfully!")
