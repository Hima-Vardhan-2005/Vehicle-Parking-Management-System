from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import base64
import hashlib
import hmac
import json
import re
import time

from config import settings
from database import get_db
from models import User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days
ALLOWED_PUBLIC_ROLES = {"driver", "operator"}


def create_auth_token(user: User) -> str:
    """Creates an HMAC-SHA256 signed session token containing user id and role."""
    payload = {
        "uid": user.id,
        "email": user.email,
        "role": user.role,
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(settings.SECRET_KEY.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_auth_token(token: str) -> dict:
    """Verifies token signature and expiration; raises HTTPException if invalid."""
    try:
        b64, sig = token.strip().split(".", 1)
        expected = hmac.new(settings.SECRET_KEY.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            raise ValueError("Signature mismatch")
        padding = "=" * (-len(b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(b64 + padding).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            raise ValueError("Token expired")
        return payload
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
        )


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """FastAPI dependency requiring any registered & logged-in user via Bearer token."""
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please register or log in before sending details.",
        )
    token = auth_header[7:].strip()
    payload = verify_auth_token(token)
    user = db.query(User).filter(User.id == payload.get("uid")).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found. Please log in again.",
        )
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """FastAPI dependency enforcing authenticated admin access on protected routes."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Restricted: only Admin accounts can access this panel",
        )
    return current_user

class RegisterRequest(BaseModel):
    fullName: str
    email: str
    phone: str
    password: str
    role: Optional[str] = "driver"

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    full_name = req.fullName.strip()
    email = req.email.strip().lower()
    phone = req.phone.strip()
    password = req.password
    requested_role = (req.role or "driver").strip().lower()

    if requested_role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator accounts cannot be created through public registration.",
        )

    if requested_role not in ALLOWED_PUBLIC_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid account role. Choose 'driver' or 'operator'.",
        )

    if not full_name or not email or not phone or not password:
        raise HTTPException(status_code=400, detail="Please fill in all required fields")

    if not re.match(EMAIL_REGEX, email):
        raise HTTPException(status_code=400, detail="Please provide a valid email address")

    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long")

    existing_user = db.query(User).filter(User.email == email).first()
    if existing_user:
        raise HTTPException(status_code=409, detail="An account with this email address already exists")

    new_user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        role=requested_role
    )
    new_user.set_password(password)

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return {
            "message": "Account registered successfully",
            "user": new_user.to_dict()
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database error occurred: {str(e)}")

@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    email = req.email.strip().lower()
    password = req.password

    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")

    user = db.query(User).filter(User.email == email).first()
    if not user or not user.check_password(password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "message": "Login successful",
        "user": user.to_dict(),
        "token": create_auth_token(user),
    }
