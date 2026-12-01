import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

class Settings:
    PROJECT_NAME: str = "Smart Vehicle Parking Management System"
    DATABASE_URL: str = os.environ.get(
        "DATABASE_URL", 
        f"sqlite:///{BASE_DIR / 'parking_system.db'}"
    )
    SECRET_KEY: str = os.environ.get("SECRET_KEY", "smart-vehicle-parking-secret-key-2026")

settings = Settings()
