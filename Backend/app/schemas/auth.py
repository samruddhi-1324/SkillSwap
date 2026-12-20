from datetime import datetime
from enum import Enum
from pydantic import BaseModel, EmailStr, Field

from app.models.enums import UserRole
from app.schemas.common import ORMModel


class TwoFactorChannel(str, Enum):
    EMAIL = "EMAIL"
    SMS = "SMS"


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    phone: str | None = Field(default=None, max_length=20)
    bio: str | None = None
    location: str | None = Field(default=None, max_length=150)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(ORMModel):
    user_id: int
    name: str
    email: EmailStr
    phone: str | None
    bio: str | None
    location: str | None
    role: UserRole
    created_at: datetime
    updated_at: datetime


class PublicUserOut(ORMModel):
    user_id: int
    name: str
    bio: str | None
    location: str | None
    role: UserRole
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    user: UserOut


class UserUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    phone: str | None = Field(default=None, max_length=20)
    bio: str | None = None
    location: str | None = Field(default=None, max_length=150)


class TwoFactorSendRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    channel: TwoFactorChannel = TwoFactorChannel.EMAIL
    phone: str | None = Field(default=None, max_length=20)


class TwoFactorSendResponse(BaseModel):
    success: bool = True
    channel: TwoFactorChannel
    delivery_mode: str = "mock"
    destination: str
    expires_in_seconds: int = 300
    dev_otp: str | None = None


class TwoFactorVerifyRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)
