"""Tiny forward-only migration runner (SQLite `PRAGMA user_version`).

The project talks to SQLite through raw SQL (no ORM), so Alembic would add SQLAlchemy purely to
run hand-written DDL. Each migration here is a plain function; add a new one at the end of
MIGRATIONS and never edit an old one. Swapping to Postgres later = port these to Alembic revisions."""
from __future__ import annotations

import sqlite3
from collections.abc import Callable


def _script(c: sqlite3.Connection, sql: str) -> None:
    """executescript() issues an implicit COMMIT, which would defeat per-migration atomicity."""
    for stmt in sql.split(";"):
        if stmt.strip():
            c.execute(stmt)


def _v1_baseline(c: sqlite3.Connection) -> None:
    """The POC schema (sessions.user_id was a free-text 'local')."""
    _script(c, """
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL DEFAULT 'local', created_at REAL NOT NULL,
      status TEXT NOT NULL, config TEXT NOT NULL, transcript TEXT, report TEXT);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id, created_at DESC);
    """)


def _v2_accounts(c: sqlite3.Connection) -> None:
    """Users, refresh tokens, resets, credit ledger; sessions now require a real owner."""
    _script(c, """
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      target_role TEXT NOT NULL DEFAULT '',
      level TEXT NOT NULL DEFAULT '',
      credits INTEGER NOT NULL DEFAULT 30 CHECK (credits >= 0),
      preferences TEXT NOT NULL DEFAULT '{}',
      onboarded INTEGER NOT NULL DEFAULT 0,
      created_at REAL NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1);

    CREATE TABLE refresh_tokens (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      user_agent TEXT NOT NULL DEFAULT '',
      ip TEXT NOT NULL DEFAULT '',
      created_at REAL NOT NULL,
      expires_at REAL NOT NULL,
      used_at REAL,
      revoked_at REAL);
    CREATE INDEX idx_rt_user ON refresh_tokens(user_id);
    CREATE INDEX idx_rt_family ON refresh_tokens(family_id);

    CREATE TABLE password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at REAL NOT NULL,
      used_at REAL);

    CREATE TABLE credit_ledger (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      session_id TEXT,
      balance_after INTEGER NOT NULL,
      created_at REAL NOT NULL);
    CREATE INDEX idx_ledger_user ON credit_ledger(user_id, created_at DESC);
    -- one charge and one refund per session: makes settlement idempotent
    CREATE UNIQUE INDEX idx_ledger_session_reason ON credit_ledger(session_id, reason) WHERE session_id IS NOT NULL;
    """)

    # Rebuild sessions with a required, indexed FK. Pre-auth rows have no owner, so they are
    # parked (not deleted) in sessions_legacy.
    c.execute("DROP INDEX IF EXISTS idx_sessions_user")
    c.execute("ALTER TABLE sessions RENAME TO sessions_legacy")
    _script(c, """
    CREATE TABLE sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at REAL NOT NULL,
      status TEXT NOT NULL,
      config TEXT NOT NULL,
      transcript TEXT,
      report TEXT,
      started_at REAL,
      ended_at REAL,
      minutes_used INTEGER,
      progress TEXT,
      share_token TEXT UNIQUE);
    CREATE INDEX idx_sessions_user ON sessions(user_id, created_at DESC);
    """)
    if c.execute("SELECT COUNT(*) FROM sessions_legacy").fetchone()[0] == 0:
        c.execute("DROP TABLE sessions_legacy")


MIGRATIONS: list[Callable[[sqlite3.Connection], None]] = [_v1_baseline, _v2_accounts]


def migrate(c: sqlite3.Connection) -> int:
    """`c` must be opened with isolation_level=None (autocommit) so BEGIN/COMMIT are ours."""
    current = c.execute("PRAGMA user_version").fetchone()[0]
    for i, fn in enumerate(MIGRATIONS[current:], start=current + 1):
        try:
            c.execute("BEGIN")
            fn(c)
            c.execute(f"PRAGMA user_version={i}")
            c.execute("COMMIT")
        except Exception:
            c.execute("ROLLBACK")
            raise
    return len(MIGRATIONS)
