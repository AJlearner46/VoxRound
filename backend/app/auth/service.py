"""User + session-token persistence and the refresh-rotation state machine."""
from __future__ import annotations

import json
import sqlite3
import time
import uuid

from app.auth import security
from app.config import settings
from app.credits.service import apply as apply_credits
from app.store import db

PUBLIC_FIELDS = ("id", "email", "name", "target_role", "level", "credits", "onboarded", "created_at")
PREF_KEYS = {
    "default_persona": str, "default_minutes": int, "captions": bool, "language": str, "theme": str,
    "audio_input": str, "audio_output": str, "noise_suppression": bool,
    "default_llm": dict, "default_stt": dict, "default_tts": dict,
    "audio_retention": int, "notify_report_ready": bool, "notify_low_credits": bool,
}


class EmailTaken(Exception):
    pass


def public_user(row: dict) -> dict:
    out = {k: row[k] for k in PUBLIC_FIELDS}
    out["onboarded"] = bool(out["onboarded"])
    out["preferences"] = json.loads(row["preferences"] or "{}")
    return out


async def get_user(user_id: str) -> dict | None:
    row = await db.run("SELECT * FROM users WHERE id=?", (user_id,), fetch="one")
    return dict(row) if row else None


async def get_user_by_email(email: str) -> dict | None:
    row = await db.run("SELECT * FROM users WHERE email=?", (email.lower(),), fetch="one")
    return dict(row) if row else None


async def create_user(email: str, password: str, name: str) -> dict:
    pw = security.hash_password(password)  # CPU-heavy: done before taking the write lock
    uid = uuid.uuid4().hex

    def tx(c: sqlite3.Connection):
        try:
            c.execute("INSERT INTO users(id,email,password_hash,name,credits,created_at) VALUES(?,?,?,?,0,?)",
                      (uid, email.lower(), pw, name, time.time()))
        except sqlite3.IntegrityError:
            raise EmailTaken from None
        apply_credits(c, uid, settings.signup_credits, "signup_grant")

    await db.transact(tx)
    return await get_user(uid)  # type: ignore[return-value]


# ------------------------------------------------------------------ refresh tokens
async def issue_tokens(user: dict, *, family_id: str | None = None, user_agent: str = "", ip: str = "") -> dict:
    family_id = family_id or uuid.uuid4().hex
    refresh = security.new_opaque_token()
    now = time.time()
    await db.run(
        "INSERT INTO refresh_tokens(id,family_id,user_id,token_hash,user_agent,ip,created_at,expires_at) "
        "VALUES(?,?,?,?,?,?,?,?)",
        (uuid.uuid4().hex, family_id, user["id"], security.hash_token(refresh), user_agent[:300], ip,
         now, now + settings.refresh_ttl_days * 86400))
    access, ttl = security.create_access_token(user["id"], family_id)
    return {"access_token": access, "expires_in": ttl, "refresh_token": refresh, "family_id": family_id}


async def rotate(refresh_token: str, *, user_agent: str = "", ip: str = "") -> tuple[str, dict | None]:
    """Returns (status, tokens|None); status in ok | invalid | retry | reuse.

    `reuse` means an already-rotated token was replayed outside the grace window: the whole family
    is revoked, since either the legitimate client or a thief now holds a dead token.
    `retry` is a benign race (two tabs refreshing at once): reject without revoking."""
    th = security.hash_token(refresh_token)
    new = security.new_opaque_token()

    def tx(c: sqlite3.Connection):
        now = time.time()
        row = c.execute("SELECT * FROM refresh_tokens WHERE token_hash=?", (th,)).fetchone()
        if row is None or row["revoked_at"]:
            return "invalid", None, None
        if row["used_at"]:
            if now - row["used_at"] < settings.refresh_grace_seconds:
                return "retry", None, None
            c.execute("UPDATE refresh_tokens SET revoked_at=? WHERE family_id=? AND revoked_at IS NULL",
                      (now, row["family_id"]))
            return "reuse", None, None
        if row["expires_at"] < now:
            return "invalid", None, None
        user = c.execute("SELECT * FROM users WHERE id=? AND is_active=1", (row["user_id"],)).fetchone()
        if user is None:
            return "invalid", None, None
        c.execute("UPDATE refresh_tokens SET used_at=? WHERE id=?", (now, row["id"]))
        c.execute(
            "INSERT INTO refresh_tokens(id,family_id,user_id,token_hash,user_agent,ip,created_at,expires_at) "
            "VALUES(?,?,?,?,?,?,?,?)",
            (uuid.uuid4().hex, row["family_id"], row["user_id"], security.hash_token(new),
             user_agent[:300], ip, now, now + settings.refresh_ttl_days * 86400))
        return "ok", dict(user), row["family_id"]

    status, user, family = await db.transact(tx)
    if status != "ok":
        return status, None
    access, ttl = security.create_access_token(user["id"], family)
    return "ok", {"access_token": access, "expires_in": ttl, "refresh_token": new, "family_id": family,
                  "user": user}


async def family_of(refresh_token: str) -> str | None:
    row = await db.run("SELECT family_id FROM refresh_tokens WHERE token_hash=?",
                       (security.hash_token(refresh_token),), fetch="one")
    return row["family_id"] if row else None


async def revoke_family(family_id: str) -> None:
    await db.run("UPDATE refresh_tokens SET revoked_at=? WHERE family_id=? AND revoked_at IS NULL",
                 (time.time(), family_id))


async def revoke_all(user_id: str, except_family: str | None = None) -> None:
    await db.run("UPDATE refresh_tokens SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL "
                 "AND family_id != ?", (time.time(), user_id, except_family or ""))


async def active_sessions(user_id: str) -> list[dict]:
    rows = await db.run(
        "SELECT family_id, MIN(created_at) AS signed_in, MAX(created_at) AS last_active, "
        "MAX(user_agent) AS user_agent, MAX(ip) AS ip FROM refresh_tokens "
        "WHERE user_id=? AND revoked_at IS NULL AND expires_at>? GROUP BY family_id "
        "HAVING SUM(CASE WHEN used_at IS NULL THEN 1 ELSE 0 END) > 0 ORDER BY last_active DESC",
        (user_id, time.time()), fetch="all")
    return [dict(r) for r in rows]


# ------------------------------------------------------------------ profile
async def update_profile(user_id: str, fields: dict) -> dict:
    fields = dict(fields)
    prefs_patch = fields.pop("preferences", None)

    def tx(c: sqlite3.Connection):
        if prefs_patch is not None:
            cur = json.loads(c.execute("SELECT preferences FROM users WHERE id=?", (user_id,)).fetchone()[0] or "{}")
            cur.update(prefs_patch)
            fields["preferences"] = json.dumps(cur)
        if fields:
            sets = ",".join(f"{k}=?" for k in fields)  # keys whitelisted by the router's model
            c.execute(f"UPDATE users SET {sets} WHERE id=?", (*fields.values(), user_id))

    await db.transact(tx)
    return await get_user(user_id)  # type: ignore[return-value]


async def set_password(user_id: str, password: str) -> None:
    pw = security.hash_password(password)
    await db.run("UPDATE users SET password_hash=? WHERE id=?", (pw, user_id))


async def delete_user(user_id: str) -> None:
    await db.run("DELETE FROM users WHERE id=?", (user_id,))  # FK cascade removes everything owned


async def export_user(user_id: str) -> dict:
    user = await get_user(user_id)
    sessions = await db.list_sessions(user_id, limit=10_000)
    ledger = await db.run("SELECT delta,reason,session_id,balance_after,created_at FROM credit_ledger "
                          "WHERE user_id=? ORDER BY created_at", (user_id,), fetch="all")
    return {"exported_at": time.time(), "profile": public_user(user) if user else None,
            "sessions": [{k: v for k, v in s.items() if k not in ("user_id", "share_token")} for s in sessions],
            "credit_ledger": [dict(r) for r in ledger]}


# ------------------------------------------------------------------ password reset
async def create_reset_token(user_id: str) -> str:
    token = security.new_opaque_token()
    await db.run("DELETE FROM password_resets WHERE user_id=?", (user_id,))
    await db.run("INSERT INTO password_resets(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)",
                 (uuid.uuid4().hex, user_id, security.hash_token(token), time.time() + 3600))
    return token


async def consume_reset_token(token: str) -> str | None:
    th = security.hash_token(token)

    def tx(c: sqlite3.Connection):
        row = c.execute("SELECT * FROM password_resets WHERE token_hash=?", (th,)).fetchone()
        if not row or row["used_at"] or row["expires_at"] < time.time():
            return None
        c.execute("UPDATE password_resets SET used_at=? WHERE id=?", (time.time(), row["id"]))
        return row["user_id"]

    return await db.transact(tx)
