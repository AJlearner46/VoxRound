"""One call = one pipeline:

  mic -> [Silero VAD + Smart Turn] -> STT -> InterviewerProcessor (LangGraph) -> TTS -> speaker

Everything is streaming: STT emits a transcript at end-of-turn, LLM tokens flow to TTS which
starts speaking at the first sentence boundary.

After the call (off the hot path): persist transcript -> settle credits -> evaluate."""
from __future__ import annotations

import asyncio
import time

from loguru import logger
from pipecat.audio.vad.silero import SileroVADAnalyzer
from pipecat.audio.vad.vad_analyzer import VADParams
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineParams, PipelineWorker
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import (
    LLMContextAggregatorPair,
    LLMUserAggregatorParams,
)
from pipecat.transports.base_transport import TransportParams
from pipecat.transports.smallwebrtc.transport import SmallWebRTCTransport
from pipecat.workers.runner import WorkerRunner

from app.credits.service import credits, minutes_for
from app.evaluation.evaluator import evaluate_session
from app.interview.graph import InterviewConfig, InterviewSession
from app.providers import registry
from app.store import db
from app.voice.processor import InterviewerProcessor

RECONNECT_GRACE_S = 20  # how long a dropped client may take to come back before the call is ended


def icfg_from(cfg: dict) -> InterviewConfig:
    return InterviewConfig(
        role=cfg["role"], level=cfg["level"], candidate_name=cfg.get("candidate_name") or "there",
        total_minutes=cfg["minutes"], persona_id=cfg["persona"], custom_persona=cfg.get("custom_persona"),
        interview_type=cfg.get("interview_type", "mixed"),
        resume=cfg["resume_profile"], jd=cfg["jd_profile"])


async def run_bot(connection, session_id: str, cfg: dict) -> None:
    """`cfg` is the persisted session config (see main.py create_session)."""
    row = await db.get_session(session_id)  # trusted internal read: ownership was checked at /api/offer
    user_id = row["user_id"] if row else None
    try:
        llm = registry.build_llm(cfg["llm"]["provider"], cfg["llm"]["model"])
        stt = registry.build_stt(cfg["stt"]["provider"], cfg["stt"]["model"])
        tts = registry.build_tts(cfg["tts"]["provider"], cfg["tts"]["model"])
    except Exception as e:  # noqa: BLE001
        logger.error(f"[{session_id}] provider setup failed: {e}")
        await db.update(session_id, status="failed")  # never charged
        return

    icfg = icfg_from(cfg)
    session = InterviewSession(session_id, icfg, llm)
    interviewer = InterviewerProcessor(session)
    llm.on_fallback = interviewer.notify_fallback

    transport = SmallWebRTCTransport(
        webrtc_connection=connection,
        params=TransportParams(audio_in_enabled=True, audio_out_enabled=True))

    # stop_secs is short on purpose: Smart Turn (not the silence timer) decides whether a
    # pause is a finished answer or the candidate thinking.
    pair = LLMContextAggregatorPair(
        LLMContext(),
        user_params=LLMUserAggregatorParams(
            vad_analyzer=SileroVADAnalyzer(params=VADParams(stop_secs=0.3))))

    pipeline = Pipeline([transport.input(), stt, pair.user(), interviewer, tts,
                         transport.output(), pair.assistant()])
    worker = PipelineWorker(pipeline, params=PipelineParams(enable_metrics=True))
    state = {"connected": False, "crashed": False}

    @transport.event_handler("on_client_connected")
    async def _connected(_t, _c):
        state["connected"] = True
        if not interviewer.started:
            await db.update(session_id, status="live", started_at=time.time())
            asyncio.create_task(interviewer.start_interview())
        else:
            interviewer.notify(type="reconnected")

    @transport.event_handler("on_client_disconnected")
    async def _disconnected(_t, _c):
        state["connected"] = False

        async def end_if_gone():
            await asyncio.sleep(RECONNECT_GRACE_S)  # allow an auto-retry to reattach
            if not state["connected"]:
                await worker.cancel()
        asyncio.create_task(end_if_gone())

    runner = WorkerRunner(handle_sigint=False)
    await runner.add_workers(worker)
    try:
        await runner.run(auto_end=True)
    except Exception as e:  # noqa: BLE001
        state["crashed"] = True
        logger.exception(f"[{session_id}] pipeline crashed: {e}")
    finally:
        await _finish(session_id, user_id, session, llm, icfg, row, crashed=state["crashed"])


async def _finish(session_id: str, user_id: str | None, session: InterviewSession, llm, icfg: InterviewConfig,
                  row: dict | None, *, crashed: bool = False) -> None:
    """Persist the transcript immediately, settle credits, then evaluate off the hot path."""
    try:
        snap = await session.snapshot()
        history = snap.get("history", [])
        answered = sum(1 for h in history if h["role"] == "candidate")
        ended = time.time()
        # A crash before the candidate really got going is the platform's fault: no charge.
        billable = answered >= (2 if crashed else 1)
        await db.update(session_id, transcript=history, ended_at=ended,
                        status="evaluating" if history and answered else "empty",
                        progress={"step": "transcribing"})
        if billable and user_id:
            started = (await db.get_session(session_id) or {}).get("started_at") or ended
            mins = minutes_for(ended - started, int(icfg.total_minutes))
            await credits.charge_session(user_id, session_id, mins)
        if history and answered:
            await run_evaluation(session_id, history, icfg, llm)
    except Exception as e:  # noqa: BLE001 - transcript is already saved; report can be retried
        logger.exception(f"[{session_id}] finishing failed: {e}")
        await db.update(session_id, status="eval_failed")


async def run_evaluation(session_id: str, history: list[dict], icfg: InterviewConfig, llm) -> None:
    """Also used by POST /api/sessions/{id}/retry-evaluation."""
    async def progress(step: str):
        await db.update(session_id, progress={"step": step})
    await db.update(session_id, status="evaluating", progress={"step": "transcribing"})
    try:
        report = await evaluate_session(history, icfg, llm, on_progress=progress)
        ok = report.get("rubric") is not None
        await db.update(session_id, report=report, status="completed" if ok else "eval_failed",
                        progress={"step": "done"} if ok else None)
    except Exception as e:  # noqa: BLE001
        logger.exception(f"[{session_id}] evaluation failed: {e}")
        await db.update(session_id, status="eval_failed", progress=None)
