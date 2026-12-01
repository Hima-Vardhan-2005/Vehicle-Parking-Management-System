from pydantic import BaseModel, EmailStr
from typing import Optional

class UserRegister(BaseModel):
    fullName: str
    phone: str
    email: EmailStr
    role: Optional[str] = "driver"
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str
    role: str
    created_at: Optional[str] = None

class AuthResponse(BaseModel):
    message: str
    user: UserResponse
