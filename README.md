# Smart Vehicle Parking Management System

Full-stack web application built with **React (Vite)**, **FastAPI**, **SQLite (SQLAlchemy)**, and **PyTorch / YOLOv8** computer vision for Aizawl, Mizoram. Drivers can search nearby parking spaces on an interactive map, book Car/Bike/EV bays, landowners can evaluate land images for commercial parking feasibility across four criteria, and admins can verify qualified spaces before publishing them live.

---

## Key Features

- **Interactive Parking Finder & Slot Booking:** Landmark/GPS location search across Mizoram with radius filtering, live **Leaflet / OpenStreetMap** markers, real-time bay availability (`empty`, `booked`, `filled`), slot reservation, cancellation, and booking history ledger.
- **Rent Land as Parking (Single-Shot AI Evaluation):** Upload a plot photo and enter only plot area and slope inclination. A multi-model vision pipeline detects ground surface, lighting, rain shelter/drainage, road access, perimeter fencing, and single-bay vs. multi-bay car/bike capacity, returning scores across **Sanitation**, **Lighting**, **Security from Rain**, and **Other** with a hoverable calculation breakdown.
- **4-Section Deep Learning Evaluator & Guardrails:** `MobileNetV2` multi-head model trained on 170,433 training images (9,140 test images across `CNRPark+EXT`, surveillance frames, and reference lots) paired with `YOLOv8` vehicle/slot detection, `U-Net` ground segmentation, illumination classification, OpenCV telemetry, and automated alerts when uploaded images are not parking spaces or plots.
- **Admin-Only Verification Workflow:** Registered users whose plots score **70+** can submit verified location details and photos for review; admins sign into an **Admin Verification Panel** (guarded by signed Bearer tokens and `admin` role checks) to approve or reject plots and publish approved spaces to the live map.
- **Role-Safe Modal Authentication:** Mini modal dialogs for Login and Registration accessible from any view, restricting public sign-ups to standard driver/operator roles.

---

## Project Structure

```text
Vehicle Parking Managemnet System/
├── backend/                        # FastAPI REST API, ML Pipeline & SQLite DB
│   ├── main.py                     # FastAPI entrypoint, CORS & startup initialization
│   ├── config.py                   # Database & token settings
│   ├── database.py                 # SQLAlchemy engine, migrations & admin seed
│   ├── models.py                   # User, ParkingLocation, ParkingSlot, BookingHistory, LandAssessment
│   ├── requirements.txt            # FastAPI, Uvicorn, SQLAlchemy, PyTorch/TorchVision, Ultralytics, OpenCV
│   ├── ml_pipeline/
│   │   ├── land_4section_model.py  # MobileNetV2 4-section model (170k+ train / 9k test)
│   │   ├── parking_evaluator.py    # Combined YOLOv8, U-Net, lighting & 4-section evaluator
│   │   └── models/                 # Trained .pth / .pt checkpoints
│   └── routes/
│       ├── auth.py                 # Register, login, HMAC tokens & role guards
│       └── parking.py              # Map locations, bookings, land assessment & admin verification routes
│
└── frontend/                       # React (Vite) Single Page Application
    ├── src/
    │   ├── App.jsx                 # Page routing & global AuthModal control
    │   ├── components/
    │   │   └── AuthModal.jsx       # Native dialog modal for Login & Register
    │   ├── pages/
    │   │   ├── parking/            # ParkingFinder.jsx & Leaflet ParkingMap.jsx
    │   │   ├── history/            # BookingHistory.jsx
    │   │   ├── land/               # LandAssessment.jsx (4-section evaluator & submission)
    │   │   ├── admin/              # AdminVerificationPanel.jsx (admin-only queue)
    │   │   ├── login/              # LoginPage.jsx
    │   │   └── register/           # RegisterPage.jsx
    │   └── services/               # authService.js & parkingService.js
    └── package.json
```

---

## How to Run

### 1. Install & Start the FastAPI Backend
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 5000 --host 127.0.0.1
```
> - API: `http://127.0.0.1:5000`
> - OpenAPI Docs: `http://127.0.0.1:5000/docs`
> - Seeded admin login (if no admin account exists): `admin@parking.com` / `admin123`

### 2. Install & Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```
> Open `http://localhost:5173` in your browser.
