from datetime import datetime, timedelta, timezone
import secrets
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.email import send_otp_email
from app.core.exceptions import AppException, ConflictException, UnauthorizedException
from app.core.security import create_access_token, hash_password, revoke_token, verify_password
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    TwoFactorChannel,
    TwoFactorSendRequest,
    TwoFactorSendResponse,
    TwoFactorVerifyRequest,
    UserOut,
)

_pending_otps: dict[str, tuple[str, datetime]] = {}


def register_user(db: Session, payload: RegisterRequest) -> AuthResponse:
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing is not None:
        raise ConflictException("An account with this email already exists", code="EMAIL_EXISTS")

    user = User(
        name=payload.name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        phone=payload.phone,
        bio=payload.bio,
        location=payload.location,
        role=UserRole.USER,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token, _jti, expires_at = create_access_token(user.user_id, user.role.value)
    return AuthResponse(access_token=token, expires_at=expires_at, user=UserOut.model_validate(user))


def login_user(db: Session, payload: LoginRequest) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedException("Invalid email or password", code="INVALID_CREDENTIALS")

    token, _jti, expires_at = create_access_token(user.user_id, user.role.value)
    return AuthResponse(access_token=token, expires_at=expires_at, user=UserOut.model_validate(user))


def logout_user(jti: str, exp: int) -> None:
    expires_at = datetime.fromtimestamp(exp, tz=timezone.utc)
    revoke_token(jti, expires_at=expires_at)


def send_two_factor_otp(db: Session, payload: TwoFactorSendRequest) -> TwoFactorSendResponse:
    email_key = payload.email.lower()
    user = db.scalar(select(User).where(User.email == email_key))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedException("Invalid email or password", code="INVALID_CREDENTIALS")

    if payload.channel == TwoFactorChannel.SMS:
        phone = (payload.phone or user.phone or "").strip()
        if not phone:
            raise AppException("Phone number is required for SMS 2FA", code="PHONE_REQUIRED")
        destination = f"***{phone[-4:]}" if len(phone) >= 4 else phone
    else:
        local, _, domain = email_key.partition("@")
        destination = f"{local[:2]}***@{domain}"

    otp = f"{secrets.randbelow(900000) + 100000}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
    _pending_otps[email_key] = (otp, expires_at)

    sent_via_smtp = False
    if payload.channel == TwoFactorChannel.EMAIL:
        sent_via_smtp = send_otp_email(email_key, otp)

    settings = get_settings()
    delivery_mode = "smtp" if sent_via_smtp else "mock"
    return TwoFactorSendResponse(
        channel=payload.channel,
        delivery_mode=delivery_mode,
        destination=destination,
        expires_in_seconds=300,
        dev_otp=otp if (not sent_via_smtp and settings.app_env == "development") else None,
    )


def verify_two_factor_otp(db: Session, payload: TwoFactorVerifyRequest) -> AuthResponse:
    email_key = payload.email.lower()
    entry = _pending_otps.get(email_key)
    if entry is None:
        raise UnauthorizedException("No active 2FA code found for this account", code="OTP_NOT_FOUND")

    expected_otp, expires_at = entry
    if datetime.now(timezone.utc) > expires_at:
        _pending_otps.pop(email_key, None)
        raise UnauthorizedException("2FA verification code has expired", code="OTP_EXPIRED")

    if payload.otp.strip() != expected_otp:
        raise UnauthorizedException("Invalid 2FA verification code", code="INVALID_OTP")

    _pending_otps.pop(email_key, None)
    user = db.scalar(select(User).where(User.email == email_key))
    if user is None:
        raise UnauthorizedException("User account not found", code="USER_NOT_FOUND")

    token, _jti, token_exp = create_access_token(user.user_id, user.role.value)
    return AuthResponse(access_token=token, expires_at=token_exp, user=UserOut.model_validate(user))
