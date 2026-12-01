from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import re

from database import get_db
from models import User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'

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
        role=req.role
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
        "user": user.to_dict()
    }
