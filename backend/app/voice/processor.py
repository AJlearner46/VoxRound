"""Bridge between Pipecat frames and the LangGraph interviewer."""
from __future__ import annotations

import asyncio
import time

from loguru import logger
from pipecat.frames.frames import (
    EndTaskFrame,
    Frame,
    LLMContextFrame,
    LLMFullResponseEndFrame,
    LLMFullResponseStartFrame,
    TextFrame,
    VADUserStartedSpeakingFrame,
    VADUserStoppedSpeakingFrame,
)
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.processors.frameworks.rtvi.frames import RTVIClientMessageFrame, RTVIServerMessageFrame

from app.interview.graph import InterviewSession


class InterviewerProcessor(FrameProcessor):
    """Replaces the usual LLM service. Receives the finished user turn (decided by VAD +
    Smart Turn upstream), runs one graph step and streams tokens downstream to TTS.

    It also measures speaking time and in-turn pauses from raw VAD frames; these feed the
    speech analytics in the post-interview report at no latency cost."""

    def __init__(self, session: InterviewSession, **kw):
        super().__init__(**kw)
        self._session = session
        self._speech_secs = 0.0
        self._pause_secs = 0.0
        self._speech_start: float | None = None
        self._last_stop: float | None = None
        self._max_pause = 0.0
        self.started = False

    async def start_interview(self) -> None:
        if self.started:  # a reconnect must not restart the interview
            return
        self.started = True
        await self._respond(None)

    # ---- server -> client events (RTVI "server-message"; the UI listens in onServerMessage)
    def notify(self, **data) -> None:
        asyncio.create_task(self.push_frame(RTVIServerMessageFrame(data=data)))

    def notify_fallback(self, failed: str, using: str) -> None:
        self.notify(type="provider_fallback", failed=failed, using=using)

    async def _speak_scripted(self, text: str) -> None:
        await self.push_frame(LLMFullResponseStartFrame())
        f = TextFrame(text)
        f.includes_inter_frame_spaces = True
        await self.push_frame(f)
        await self.push_frame(LLMFullResponseEndFrame())

    async def process_frame(self, frame: Frame, direction: FrameDirection):
        await super().process_frame(frame, direction)

        if isinstance(frame, VADUserStartedSpeakingFrame):
            now = time.monotonic()
            self._speech_start = now
            if self._last_stop is not None and self._speech_secs > 0:
                gap = now - self._last_stop
                if gap > 1.5:  # only count real thinking pauses
                    self._pause_secs += gap
                    self._max_pause = max(self._max_pause, gap)
        elif isinstance(frame, VADUserStoppedSpeakingFrame):
            now = time.monotonic()
            if self._speech_start is not None:
                self._speech_secs += now - self._speech_start
            self._last_stop = now

        if isinstance(frame, RTVIClientMessageFrame):
            if frame.type == "pause":  # "I need a moment": acknowledge; the interviewer never speaks unprompted
                await self._speak_scripted("Of course. Take your time, I'm listening.")
                self.notify(type="paused")
            await self.push_frame(frame, direction)
            return

        if isinstance(frame, LLMContextFrame):
            text = _last_user_text(frame)
            if text:
                speech, pause, longest = self._speech_secs, self._pause_secs, self._max_pause
                self._speech_secs = self._pause_secs = self._max_pause = 0.0
                self._last_stop = self._speech_start = None
                await self._respond(text, speech, pause, longest)
            return  # context frame is consumed; our own text frames replace it
        await self.push_frame(frame, direction)

    async def _respond(self, text: str | None, speech: float = 0.0, pause: float = 0.0, longest: float = 0.0):
        await self.push_frame(LLMFullResponseStartFrame())
        try:
            async for tok in self._session.turn(text, speech, pause, longest):
                f = TextFrame(tok)
                f.includes_inter_frame_spaces = True
                await self.push_frame(f)
        finally:  # also runs on barge-in cancellation so downstream aggregators close cleanly
            await self.push_frame(LLMFullResponseEndFrame())
        snap = await self._session.snapshot()
        self.notify(type="stage", stage=snap.get("stage", "intro"), done=bool(snap.get("done")))
        if snap.get("done"):
            logger.info("interview complete, ending call")
            await self.push_frame(EndTaskFrame(), FrameDirection.UPSTREAM)


def _last_user_text(frame: LLMContextFrame) -> str | None:
    for m in reversed(frame.context.get_messages()):
        if isinstance(m, dict) and m.get("role") == "user" and isinstance(m.get("content"), str):
            return m["content"].strip()
    return None
