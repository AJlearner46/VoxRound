"""/auth endpoints. Error messages are deliberately generic: nothing here reveals whether an
email is registered (except that register must say *something* when it cannot create the account)."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.auth import ratelimit, security, service
from app.auth.deps import get_current_user
from app.auth.email import get_email_provider
from app.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])
COOKIE = "mockloop_refresh"
LEVELS = {"", "junior", "mid", "senior", "staff"}


# ------------------------------------------------------------------ models
class Password(BaseModel):
    password: str = Field(min_length=8, max_length=128)


class RegisterIn(Password):
    email: EmailStr
    name: str = Field("", max_length=60)

    @field_validator("name")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordIn(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    new_password: str = Field(min_length=8, max_length=128)


class ProfilePatch(BaseModel):
    name: str | None = Field(None, max_length=60)
    target_role: str | None = Field(None, max_length=40)
    level: str | None = None
    onboarded: bool | None = None
    preferences: dict[str, Any] | None = None

    @field_validator("level")
    @classmethod
    def _level(cls, v):
        if v is not None and v not in LEVELS:
            raise ValueError("invalid level")
        return v

    @field_validator("preferences")
    @classmethod
    def _prefs(cls, v):
        if v is None:
            return v
        unknown = set(v) - set(service.PREF_KEYS)
        if unknown:
            raise ValueError(f"unknown preferences: {sorted(unknown)}")
        for k, val in v.items():
            want = service.PREF_KEYS[k]
            if not isinstance(val, want) or (want is int and isinstance(val, bool)):
                raise ValueError(f"preference '{k}' must be {want.__name__}")
            if isinstance(val, str) and len(val) > 200:
                raise ValueError(f"preference '{k}' too long")
            if isinstance(val, dict) and (len(val) > 6 or any(not isinstance(x, str) or len(x) > 120 for x in val.values())):
                raise ValueError(f"preference '{k}' invalid")
        return v


class DeleteAccountIn(BaseModel):
    password: str = Field(min_length=1, max_length=128)


# ------------------------------------------------------------------ helpers
def _set_cookie(resp: Response, token: str) -> None:
    resp.set_cookie(COOKIE, token, max_age=settings.refresh_ttl_days * 86400, httponly=True,
                    secure=settings.cookie_secure, samesite=settings.cookie_samesite, path="/auth")


def _clear_cookie(resp: Response) -> None:
    resp.delete_cookie(COOKIE, path="/auth", secure=settings.cookie_secure, httponly=True,
                       samesite=settings.cookie_samesite)


def _session_payload(tokens: dict, user: dict) -> dict:
    return {"access_token": tokens["access_token"], "token_type": "bearer", "expires_in": tokens["expires_in"],
            "user": service.public_user(user)}


def _ua(request: Request) -> str:
    return request.headers.get("user-agent", "")


# ------------------------------------------------------------------ routes
@router.post("/register", status_code=201)
async def register(body: RegisterIn, request: Request, response: Response):
    ip = ratelimit.client_ip(request)
    ratelimit.hit(f"register:ip:{ip}", 10, 3600)
    try:
        user = await service.create_user(body.email, body.password, body.name)
    except service.EmailTaken:
        raise HTTPException(409, "We couldn't create that account. If you already have one, log in or reset "
                                 "your password.") from None
    tokens = await service.issue_tokens(user, user_agent=_ua(request), ip=ip)
    _set_cookie(response, tokens["refresh_token"])
    return _session_payload(tokens, user)


@router.post("/login")
async def login(body: LoginIn, request: Request, response: Response):
    ip = ratelimit.client_ip(request)
    email = body.email.lower()
    ratelimit.hit(f"login:ip:{ip}", 30, 600)
    ratelimit.hit(f"login:email:{email}", 8, 600)
    user = await service.get_user_by_email(email)
    ok = security.verify_password(user["password_hash"] if user else None, body.password)
    if not (user and ok and user["is_active"]):
        raise HTTPException(401, "Invalid email or password.")
    if security.needs_rehash(user["password_hash"]):
        await service.set_password(user["id"], body.password)
    tokens = await service.issue_tokens(user, user_agent=_ua(request), ip=ip)
    _set_cookie(response, tokens["refresh_token"])
    return _session_payload(tokens, user)


@router.post("/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(401, "Not authenticated")
    ratelimit.hit(f"refresh:ip:{ratelimit.client_ip(request)}", 120, 60)
    status, tokens = await service.rotate(token, user_agent=_ua(request), ip=ratelimit.client_ip(request))
    if status == "retry":  # concurrent refresh already rotated this cookie; the browser has the new one
        raise HTTPException(409, "Refresh in progress, retry")
    if status != "ok" or tokens is None:
        _clear_cookie(response)
        raise HTTPException(401, "Session expired")
    _set_cookie(response, tokens["refresh_token"])
    return _session_payload(tokens, tokens["user"])


@router.post("/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token and (family := await service.family_of(token)):
        await service.revoke_family(family)
    _clear_cookie(response)
    return {"ok": True}


@router.post("/logout-all")
async def logout_all(request: Request, response: Response, others_only: bool = False,
                     user: dict = Depends(get_current_user)):
    """Sign out everywhere. With ?others_only=true the current device stays signed in."""
    if others_only:
        await service.revoke_all(user["id"], except_family=user.get("_family"))
    else:
        await service.revoke_all(user["id"])
        _clear_cookie(response)
    return {"ok": True}


@router.get("/sessions")
async def sessions(user: dict = Depends(get_current_user)):
    rows = await service.active_sessions(user["id"])
    return {"items": [{**r, "current": r["family_id"] == user.get("_family")} for r in rows]}


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return service.public_user(user)


@router.patch("/me")
async def patch_me(body: ProfilePatch, user: dict = Depends(get_current_user)):
    fields = body.model_dump(exclude_none=True)
    if "onboarded" in fields:
        fields["onboarded"] = int(fields["onboarded"])
    updated = await service.update_profile(user["id"], fields)
    return service.public_user(updated)


@router.post("/change-password")
async def change_password(body: ChangePasswordIn, request: Request, user: dict = Depends(get_current_user)):
    ratelimit.hit(f"chpw:user:{user['id']}", 10, 600)
    if not security.verify_password(user["password_hash"], body.current_password):
        raise HTTPException(400, "Current password is incorrect.")
    await service.set_password(user["id"], body.new_password)
    await service.revoke_all(user["id"], except_family=user.get("_family"))  # sign out other devices
    return {"ok": True}


@router.post("/forgot-password")
async def forgot_password(body: ForgotIn, request: Request):
    ip = ratelimit.client_ip(request)
    email = body.email.lower()
    ratelimit.hit(f"forgot:ip:{ip}", 5, 3600)
    ratelimit.hit(f"forgot:email:{email}", 3, 3600)
    user = await service.get_user_by_email(email)
    if user and user["is_active"]:
        token = await service.create_reset_token(user["id"])
        await get_email_provider().send_password_reset(email, f"{settings.frontend_url}/reset-password?token={token}")
    return {"ok": True, "message": "If an account exists for that email, a reset link is on its way."}


@router.post("/reset-password")
async def reset_password(body: ResetIn, request: Request):
    ratelimit.hit(f"reset:ip:{ratelimit.client_ip(request)}", 10, 3600)
    user_id = await service.consume_reset_token(body.token)
    if not user_id:
        raise HTTPException(400, "This reset link is invalid or has expired.")
    await service.set_password(user_id, body.new_password)
    await service.revoke_all(user_id)
    return {"ok": True}


@router.get("/export")
async def export(user: dict = Depends(get_current_user)):
    return await service.export_user(user["id"])


@router.post("/delete-account")
async def delete_account(body: DeleteAccountIn, response: Response, user: dict = Depends(get_current_user)):
    ratelimit.hit(f"delacct:user:{user['id']}", 5, 600)
    if not security.verify_password(user["password_hash"], body.password):
        raise HTTPException(400, "Password is incorrect.")
    await service.delete_user(user["id"])
    _clear_cookie(response)
    return {"ok": True}
