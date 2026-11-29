"""Outbound email behind an interface. Dev provider logs the message instead of sending it."""
from __future__ import annotations

from typing import Protocol

from loguru import logger


class EmailProvider(Protocol):
    async def send_password_reset(self, to: str, link: str) -> None: ...


class ConsoleEmailProvider:
    async def send_password_reset(self, to: str, link: str) -> None:
        # Intentionally the only place a reset link is ever logged.
        logger.warning(f"[email:console] password reset for {to}: {link}")


_provider: EmailProvider = ConsoleEmailProvider()


def get_email_provider() -> EmailProvider:
    return _provider


def set_email_provider(p: EmailProvider) -> None:
    global _provider
    _provider = p
