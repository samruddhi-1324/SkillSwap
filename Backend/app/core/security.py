from datetime import datetime, timedelta, timezone
import uuid
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import jwt

from app.core.config import get_settings

_password_hasher = PasswordHasher()
_revoked_tokens: dict[str, datetime] = {}


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plain-text password against its stored Argon2 hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except VerifyMismatchError:
        return False


def create_access_token(user_id: int, role: str, expires_minutes: int | None = None) -> tuple[str, str, datetime]:
    """Create a signed JWT access token and return (token, jti, expires_at)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire_delta = timedelta(minutes=expires_minutes or settings.jwt_access_token_expire_minutes)
    expires_at = now + expire_delta
    jti = uuid.uuid4().hex

    payload = {
        "sub": str(user_id),
        "role": role,
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return token, jti, expires_at


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT access token."""
    settings = get_settings()
    return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])


def revoke_token(jti: str, expires_at: datetime | None = None) -> None:
    """Add a token JTI to the in-memory revocation list and prune expired entries."""
    now = datetime.now(timezone.utc)
    expired = [key for key, exp in _revoked_tokens.items() if exp <= now]
    for key in expired:
        _revoked_tokens.pop(key, None)

    _revoked_tokens[jti] = expires_at or (now + timedelta(days=1))


def is_token_revoked(jti: str) -> bool:
    """Return True if the token JTI has been revoked via logout."""
    exp = _revoked_tokens.get(jti)
    if exp is None:
        return False
    if exp <= datetime.now(timezone.utc):
        _revoked_tokens.pop(jti, None)
        return False
    return True
