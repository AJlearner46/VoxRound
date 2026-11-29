"""SQLite persistence behind a tiny repository. Swap for Postgres by re-implementing these
functions; callers never see SQL. Schema changes go through app/store/migrations.py.

Ownership rule: every read/write of a user's data takes `user_id` and filters on it, so a user
can never see another user's rows (callers return 404, not 403)."""
from __future__ import annotations

import asyncio
import json
import sqlite3
import time
from collections.abc import Callable
from contextlib import closing
from typing import TypeVar

from app.config import settings
from app.store.migrations import migrate

T = TypeVar("T")
_JSON_COLS = ("config", "transcript", "report", "progress")
_UPDATABLE = {"status", "config", "transcript", "report", "started_at", "ended_at", "minutes_used",
              "progress", "share_token"}


def _conn(*, autocommit: bool = False) -> sqlite3.Connection:
    c = sqlite3.connect(settings.db_path, timeout=15, isolation_level=None if autocommit else "")
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys=ON")
    c.execute("PRAGMA journal_mode=WAL")
    return c


def init() -> None:
    with closing(_conn(autocommit=True)) as c:
        migrate(c)


def _run(sql: str, args: tuple = (), *, fetch: str | None = None):
    with closing(_conn()) as c:
        cur = c.execute(sql, args)
        c.commit()
        if fetch == "one":
            return cur.fetchone()
        if fetch == "all":
            return cur.fetchall()
        return cur.rowcount


async def run(sql: str, args: tuple = (), *, fetch: str | None = None):
    return await asyncio.to_thread(_run, sql, args, fetch=fetch)


def _transact(fn: Callable[[sqlite3.Connection], T]) -> T:
    with closing(_conn(autocommit=True)) as c:
        c.execute("BEGIN IMMEDIATE")  # take the write lock up front: no lost updates on balances
        try:
            out = fn(c)
            c.execute("COMMIT")
            return out
        except BaseException:
            c.execute("ROLLBACK")
            raise


async def transact(fn: Callable[[sqlite3.Connection], T]) -> T:
    """Run `fn(conn)` atomically in a worker thread. `fn` must be synchronous."""
    return await asyncio.to_thread(_transact, fn)


# ------------------------------------------------------------------ sessions
async def create_session(sid: str, config: dict, user_id: str) -> None:
    await run("INSERT INTO sessions(id,user_id,created_at,status,config) VALUES(?,?,?,?,?)",
              (sid, user_id, time.time(), "created", json.dumps(config)))


async def get_session(sid: str, user_id: str | None = None) -> dict | None:
    """`user_id=None` is for trusted internal callers (the voice bot); HTTP handlers must pass it."""
    if user_id is None:
        row = await run("SELECT * FROM sessions WHERE id=?", (sid,), fetch="one")
    else:
        row = await run("SELECT * FROM sessions WHERE id=? AND user_id=?", (sid, user_id), fetch="one")
    return _decode(row) if row else None


async def get_session_by_share(token: str) -> dict | None:
    row = await run("SELECT * FROM sessions WHERE share_token=?", (token,), fetch="one")
    return _decode(row) if row else None


async def list_sessions(user_id: str, limit: int = 200) -> list[dict]:
    rows = await run("SELECT * FROM sessions WHERE user_id=? ORDER BY created_at DESC LIMIT ?",
                     (user_id, limit), fetch="all")
    return [_decode(r) for r in rows]


async def delete_sessions(user_id: str, ids: list[str]) -> int:
    if not ids:
        return 0
    marks = ",".join("?" * len(ids))
    return await run(f"DELETE FROM sessions WHERE user_id=? AND id IN ({marks})", (user_id, *ids))


async def update(sid: str, **fields) -> None:
    bad = set(fields) - _UPDATABLE
    if bad:
        raise ValueError(f"cannot update {bad}")
    cols = {k: (json.dumps(v) if k in _JSON_COLS else v) for k, v in fields.items()}
    sets = ",".join(f"{k}=?" for k in cols)  # keys are whitelisted above
    await run(f"UPDATE sessions SET {sets} WHERE id=?", (*cols.values(), sid))


def _decode(row: sqlite3.Row) -> dict:
    d = dict(row)
    for k in _JSON_COLS:
        d[k] = json.loads(d[k]) if d.get(k) else None
    return d
