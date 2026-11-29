"""In-memory sliding-window rate limiter. Per-process: fine for one API worker; move to Redis
before scaling out horizontally."""
from __future__ import annotations

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

from app.config import settings

_hits: dict[str, deque[float]] = defaultdict(deque)


def reset() -> None:
    _hits.clear()


def hit(key: str, limit: int, window_s: int) -> None:
    if not settings.rate_limit_enabled:
        return
    now = time.monotonic()
    q = _hits[key]
    while q and now - q[0] > window_s:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, "Too many attempts. Please wait a moment and try again.",
                            headers={"Retry-After": str(window_s)})
    q.append(now)


def client_ip(request: Request) -> str:
    # Behind a reverse proxy, terminate X-Forwarded-For at the proxy and trust only that hop.
    return request.client.host if request.client else "unknown"
