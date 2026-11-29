from __future__ import annotations

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth import security, service

_bearer = HTTPBearer(auto_error=False)


def _unauth() -> HTTPException:
    return HTTPException(401, "Not authenticated", headers={"WWW-Authenticate": "Bearer"})


async def get_current_user(cred: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    """Resolve the access token to an active user row. The row has internal fields
    (password_hash...): never return it from a route; use service.public_user()."""
    if cred is None:
        raise _unauth()
    claims = security.decode_access_token(cred.credentials)
    if not claims:
        raise _unauth()
    user = await service.get_user(claims["sub"])
    if not user or not user["is_active"]:
        raise _unauth()
    user["_family"] = claims.get("sid")
    return user
