"""Single source of truth for selectable models. The UI dropdowns are rendered from
`catalog()`; the voice pipeline builds services from `build_stt/build_tts/build_llm`.

To add a provider: add a ProviderSpec below (and a branch in build_stt/build_tts if it is
not OpenAI-compatible). Nothing else in the codebase needs to change."""
from __future__ import annotations

import importlib.util
from dataclasses import dataclass

from app.config import settings
from app.providers.llm import LLMClient, LLMTarget


@dataclass(frozen=True)
class ProviderSpec:
    id: str
    label: str
    kind: str  # llm | stt | tts
    models: tuple[str, ...]
    env_key: str | None = None      # settings attr that must be non-empty
    module: str | None = None       # python module that must be importable
    base_url: str | None = None     # llm only
    local: bool = False
    # Typical figures shown as UI badges. Estimates, not live measurements.
    latency_ms: int | None = None
    cost: str = "Free"              # "Free" | "₹/min" | ...
    best: bool = False


PROVIDERS: list[ProviderSpec] = [
    # ---- LLM (all OpenAI-compatible) ----
    ProviderSpec("groq", "Groq (free tier)", "llm",
                 ("openai/gpt-oss-120b", "llama-3.3-70b-versatile", "llama-3.1-8b-instant"),
                 env_key="groq_api_key", base_url="https://api.groq.com/openai/v1", latency_ms=450, best=True),
    ProviderSpec("gemini", "Google Gemini (free tier)", "llm",
                 ("gemini-2.5-flash", "gemini-2.5-flash-lite"), env_key="gemini_api_key",
                 base_url="https://generativelanguage.googleapis.com/v1beta/openai/", latency_ms=700),
    ProviderSpec("ollama", "Ollama (local)", "llm", ("llama3.2:3b", "qwen2.5:7b"),
                 base_url=settings.ollama_base_url, local=True, latency_ms=1400),
    # ---- STT ----
    ProviderSpec("groq-whisper", "Groq Whisper", "stt",
                 ("whisper-large-v3-turbo", "whisper-large-v3"), env_key="groq_api_key", latency_ms=300, best=True),
    ProviderSpec("faster-whisper", "faster-whisper (local CPU)", "stt",
                 ("base", "small", "tiny"), module="faster_whisper", local=True, latency_ms=900),
    # ---- TTS ----
    ProviderSpec("kokoro", "Kokoro (local CPU)", "tts",
                 ("af_heart", "af_bella", "am_michael", "bf_emma", "bm_george"),
                 module="kokoro_onnx", local=True, latency_ms=350, best=True),
]
_BY_ID = {(p.kind, p.id): p for p in PROVIDERS}


def _available(p: ProviderSpec) -> bool:
    if p.env_key and not getattr(settings, p.env_key):
        return False
    if p.module and importlib.util.find_spec(p.module) is None:
        return False
    return True


def catalog() -> dict:
    out: dict[str, list] = {"llm": [], "stt": [], "tts": []}
    for p in PROVIDERS:
        out[p.kind].append({"id": p.id, "label": p.label, "models": list(p.models),
                            "available": _available(p), "local": p.local, "latency_ms": p.latency_ms,
                            "cost": "Free" if (p.local or p.cost == "Free") else p.cost, "best": p.best})
    return out


def _spec(kind: str, pid: str) -> ProviderSpec:
    try:
        return _BY_ID[(kind, pid)]
    except KeyError:
        raise ValueError(f"unknown {kind} provider '{pid}'") from None


def build_llm(provider: str, model: str) -> LLMClient:
    """Primary target first, then every other *available, non-local* LLM provider as a
    fallback, so a rate limit on one free tier degrades gracefully."""
    def target(p: ProviderSpec, mdl: str) -> LLMTarget:
        key = getattr(settings, p.env_key) if p.env_key else ""
        return LLMTarget(p.id, mdl, p.base_url or "", key)

    primary = _spec("llm", provider)
    targets = [target(primary, model)]
    for p in PROVIDERS:
        if p.kind == "llm" and p.id != provider and not p.local and _available(p):
            targets.append(target(p, p.models[-1]))  # smallest/fastest model
    return LLMClient(targets)


def build_stt(provider: str, model: str):
    p = _spec("stt", provider)
    if not _available(p):
        raise ValueError(f"STT provider '{provider}' not available (missing key/package)")
    if provider == "groq-whisper":
        from pipecat.services.groq.stt import GroqSTTService
        return GroqSTTService(api_key=settings.groq_api_key,
                              settings=GroqSTTService.Settings(model=model))
    if provider == "faster-whisper":
        from pipecat.services.whisper.stt import WhisperSTTService
        return WhisperSTTService(settings=WhisperSTTService.Settings(model=model))
    raise ValueError(provider)


def build_tts(provider: str, voice: str):
    p = _spec("tts", provider)
    if not _available(p):
        raise ValueError(f"TTS provider '{provider}' not available (missing key/package)")
    if provider == "kokoro":
        from pipecat.services.kokoro.tts import KokoroTTSService
        return KokoroTTSService(settings=KokoroTTSService.Settings(voice=voice))
    raise ValueError(provider)
