from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import TokenContext, get_current_user, get_token_context
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    TwoFactorSendRequest,
    TwoFactorSendResponse,
    TwoFactorVerifyRequest,
    UserOut,
)
from app.schemas.common import MessageResponse
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    return auth_service.register_user(db, payload)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    return auth_service.login_user(db, payload)


@router.post("/2fa/send", response_model=TwoFactorSendResponse)
def send_two_factor_code(
    payload: TwoFactorSendRequest,
    db: Session = Depends(get_db),
) -> TwoFactorSendResponse:
    return auth_service.send_two_factor_otp(db, payload)


@router.post("/2fa/verify", response_model=AuthResponse)
def verify_two_factor_code(
    payload: TwoFactorVerifyRequest,
    db: Session = Depends(get_db),
) -> AuthResponse:
    return auth_service.verify_two_factor_otp(db, payload)


@router.post("/logout", response_model=MessageResponse)
def logout(ctx: TokenContext = Depends(get_token_context)) -> MessageResponse:
    auth_service.logout_user(ctx.jti, ctx.exp)
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)
