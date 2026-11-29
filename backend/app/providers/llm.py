"""LLM access. Every supported provider speaks the OpenAI-compatible protocol, so one
client class covers Groq, Gemini, Ollama, OpenRouter, ... Adding a provider = one
registry entry, no new code."""
from __future__ import annotations

import json
import re
from collections.abc import AsyncIterator
from dataclasses import dataclass

from loguru import logger
from openai import AsyncOpenAI


@dataclass(frozen=True)
class LLMTarget:
    provider: str
    model: str
    base_url: str
    api_key: str


class LLMClient:
    """Streaming chat with ordered fallback: if a target fails *before the first token*,
    the next one is tried. One provider outage / rate limit never ends an interview."""

    def __init__(self, targets: list[LLMTarget]):
        if not targets:
            raise ValueError("at least one LLM target required")
        self.targets = targets
        self.on_fallback = None  # optional callable(failed_provider, next_provider), set by the voice bot
        self._clients: dict[str, AsyncOpenAI] = {}

    def _client(self, t: LLMTarget) -> AsyncOpenAI:
        key = f"{t.base_url}|{t.api_key[-6:]}"
        if key not in self._clients:
            self._clients[key] = AsyncOpenAI(base_url=t.base_url, api_key=t.api_key or "none",
                                             timeout=30, max_retries=0)
        return self._clients[key]

    async def stream(self, messages: list[dict], *, max_tokens: int = 220,
                     temperature: float = 0.6) -> AsyncIterator[str]:
        last_err: Exception | None = None
        for t in self.targets:
            started = False
            try:
                resp = await self._client(t).chat.completions.create(
                    model=t.model, messages=messages, stream=True,
                    max_tokens=max_tokens, temperature=temperature)
                async for chunk in resp:
                    if not chunk.choices:
                        continue
                    delta = chunk.choices[0].delta.content
                    if delta:
                        started = True
                        yield delta
                return
            except Exception as e:  # noqa: BLE001
                last_err = e
                logger.warning(f"LLM {t.provider}/{t.model} failed (started={started}): {e}")
                if started:  # cannot splice a half-finished answer onto another model
                    return
                nxt = next((x for x in self.targets[self.targets.index(t) + 1:]), None)
                if nxt and self.on_fallback:
                    try:
                        self.on_fallback(t.provider, nxt.provider)
                    except Exception:  # noqa: BLE001 - UI notice must never break the turn
                        pass
        raise RuntimeError(f"all LLM targets failed: {last_err}")

    async def complete(self, messages: list[dict], *, max_tokens: int = 1500,
                       temperature: float = 0.0) -> str:
        return "".join([c async for c in self.stream(messages, max_tokens=max_tokens,
                                                     temperature=temperature)])

    async def complete_json(self, messages: list[dict], **kw) -> dict:
        text = await self.complete(messages, **kw)
        m = re.search(r"\{.*\}", text, re.S)
        if not m:
            raise ValueError(f"no JSON in LLM output: {text[:200]}")
        return json.loads(m.group(0))
