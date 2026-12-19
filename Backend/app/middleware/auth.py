from dataclasses import dataclass
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_access_token, is_token_revoked
from app.models.enums import UserRole
from app.models.user import User

_bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class TokenContext:
    user: User
    jti: str
    exp: int


def get_token_context(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: Session = Depends(get_db),
) -> TokenContext:
    """Validate Bearer JWT, check revocation status, and load the active user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedException("Missing or invalid authorization header")

    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedException("Token has expired", code="TOKEN_EXPIRED") from exc
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedException("Invalid authentication token", code="INVALID_TOKEN") from exc

    jti = payload.get("jti")
    sub = payload.get("sub")
    exp = payload.get("exp")
    if not jti or not sub or not exp:
        raise UnauthorizedException("Malformed authentication token", code="INVALID_TOKEN")

    if is_token_revoked(jti):
        raise UnauthorizedException("Token has been revoked", code="TOKEN_REVOKED")

    try:
        user_id = int(sub)
    except ValueError as exc:
        raise UnauthorizedException("Invalid token subject", code="INVALID_TOKEN") from exc

    user = db.get(User, user_id)
    if user is None:
        raise UnauthorizedException("User account no longer exists", code="USER_NOT_FOUND")

    return TokenContext(user=user, jti=jti, exp=int(exp))


def get_current_user(ctx: TokenContext = Depends(get_token_context)) -> User:
    """Return the authenticated User ORM instance."""
    return ctx.user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Ensure the authenticated user has ADMIN role."""
    if current_user.role != UserRole.ADMIN:
        raise ForbiddenException("Administrator privileges required")
    return current_user
