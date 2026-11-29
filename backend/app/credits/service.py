"""Credits: 1 credit = 1 interview minute. All balance changes go through `_apply` inside one
write transaction together with their ledger row, so balance and ledger can never disagree.

Payments plug in later by calling `CreditsService.grant(user_id, n, "purchase:<provider>:<id>")`;
nothing else in the app needs to change."""
from __future__ import annotations

import math
import sqlite3
import time
import uuid

from app.store import db


class InsufficientCredits(Exception):
    def __init__(self, needed: int, balance: int):
        super().__init__(f"need {needed} credits, have {balance}")
        self.needed, self.balance = needed, balance


def apply(c: sqlite3.Connection, user_id: str, delta: int, reason: str, session_id: str | None = None,
          *, clamp: bool = False) -> int:
    """Synchronous core: must be called inside db.transact. Returns balance_after.
    `clamp` lets a charge take the balance to zero instead of failing (settling a finished call)."""
    row = c.execute("SELECT credits FROM users WHERE id=?", (user_id,)).fetchone()
    if row is None:
        raise LookupError("user not found")
    bal = row["credits"]
    if bal + delta < 0:
        if not clamp:
            raise InsufficientCredits(-delta, bal)
        delta = -bal
    new = bal + delta
    c.execute("UPDATE users SET credits=? WHERE id=?", (new, user_id))
    c.execute("INSERT INTO credit_ledger(id,user_id,delta,reason,session_id,balance_after,created_at) "
              "VALUES(?,?,?,?,?,?,?)", (uuid.uuid4().hex, user_id, delta, reason, session_id, new, time.time()))
    return new


def minutes_for(seconds: float, cap: int) -> int:
    """Billable minutes: rounded up, at least 1, never more than the booked length."""
    return max(1, min(cap, math.ceil(seconds / 60)))


class CreditsService:
    async def balance(self, user_id: str) -> int:
        row = await db.run("SELECT credits FROM users WHERE id=?", (user_id,), fetch="one")
        return row["credits"] if row else 0

    async def ledger(self, user_id: str, limit: int = 50, offset: int = 0) -> list[dict]:
        rows = await db.run("SELECT id,delta,reason,session_id,balance_after,created_at FROM credit_ledger "
                            "WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?",
                            (user_id, limit, offset), fetch="all")
        return [dict(r) for r in rows]

    async def ensure_can_start(self, user_id: str, minutes: int) -> None:
        bal = await self.balance(user_id)
        if bal < minutes:
            raise InsufficientCredits(minutes, bal)

    async def grant(self, user_id: str, amount: int, reason: str) -> int:
        if amount <= 0:
            raise ValueError("grant must be positive")
        return await db.transact(lambda c: apply(c, user_id, amount, reason))

    async def charge_session(self, user_id: str, session_id: str, minutes: int, label: str = "") -> int | None:
        """Deduct for a finished session. Idempotent per session. Returns balance_after, or None if
        this session was already charged."""
        def tx(c: sqlite3.Connection):
            if c.execute("SELECT 1 FROM credit_ledger WHERE session_id=? AND reason='session_charge'",
                         (session_id,)).fetchone():
                return None
            bal = apply(c, user_id, -minutes, "session_charge", session_id, clamp=True)
            c.execute("UPDATE sessions SET minutes_used=? WHERE id=?", (minutes, session_id))
            return bal
        return await db.transact(tx)

    async def refund_session(self, user_id: str, session_id: str) -> int | None:
        """Give back what a session was charged. Idempotent; None if nothing to refund."""
        def tx(c: sqlite3.Connection):
            charge = c.execute("SELECT delta FROM credit_ledger WHERE session_id=? AND user_id=? "
                               "AND reason='session_charge'", (session_id, user_id)).fetchone()
            if not charge or charge["delta"] == 0:
                return None
            if c.execute("SELECT 1 FROM credit_ledger WHERE session_id=? AND reason='session_refund'",
                         (session_id,)).fetchone():
                return None
            return apply(c, user_id, -charge["delta"], "session_refund", session_id)
        return await db.transact(tx)


credits = CreditsService()
