"""Password hashing (argon2id), short-lived access JWTs, opaque refresh tokens."""
from __future__ import annotations

import hashlib
import secrets
import time

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.config import settings

_ph = PasswordHasher()  # argon2id with the library's current recommended parameters
_ALG = "HS256"
# Verified against when the email is unknown, so "no such user" costs the same as "wrong password".
_DUMMY_HASH = _ph.hash("not-a-real-password")


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password_hash: str | None, password: str) -> bool:
    try:
        return _ph.verify(password_hash or _DUMMY_HASH, password) and password_hash is not None
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    return _ph.check_needs_rehash(password_hash)


def _secret() -> str:
    if not settings.jwt_secret or len(settings.jwt_secret) < 32:
        raise RuntimeError("JWT_SECRET must be set (>= 32 chars). Generate one with: "
                           "python -c \"import secrets;print(secrets.token_urlsafe(48))\"")
    return settings.jwt_secret


def assert_configured() -> None:
    _secret()


def create_access_token(user_id: str, family_id: str) -> tuple[str, int]:
    now = int(time.time())
    ttl = settings.access_ttl_minutes * 60
    token = jwt.encode({"sub": user_id, "sid": family_id, "typ": "access", "iat": now, "exp": now + ttl},
                       _secret(), algorithm=_ALG)
    return token, ttl


def decode_access_token(token: str) -> dict | None:
    try:
        claims = jwt.decode(token, _secret(), algorithms=[_ALG], options={"require": ["exp", "sub", "iat"]})
    except jwt.PyJWTError:
        return None
    return claims if claims.get("typ") == "access" else None


def new_opaque_token() -> str:
    return secrets.token_urlsafe(48)


def hash_token(token: str) -> str:
    """Refresh/reset tokens are high-entropy random strings, so a fast hash is the right tool."""
    return hashlib.sha256(token.encode()).hexdigest()
