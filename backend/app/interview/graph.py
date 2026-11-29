"""LangGraph interviewer.

    analyze (rules) -> plan (rules) -> respond (streams LLM tokens, or scripted text)

Only `respond` touches an LLM, and the opening / closing lines are scripted (zero-latency).
Tokens leave the graph through LangGraph's custom stream so the voice pipeline can start TTS on
the first sentence while the rest is still generating."""
from __future__ import annotations

import time
from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from typing import TypedDict

from langgraph.checkpoint.memory import MemorySaver
from langgraph.config import get_stream_writer
from langgraph.graph import END, START, StateGraph
from loguru import logger

from app.interview import policy
from app.interview.persona import get_persona, system_prompt
from app.interview.questions import JsonQuestionBank, QuestionBank
from app.providers.llm import LLMClient

FALLBACK_LINE = "Sorry, I lost my train of thought for a second. Could you repeat that?"


@dataclass
class InterviewConfig:
    role: str = "backend"
    level: str = "mid"
    candidate_name: str = "there"
    total_minutes: float = 20
    persona_id: str = "strict_senior"
    interview_type: str = "mixed"  # mixed | technical | system_design | behavioral
    custom_persona: dict | None = None
    resume: dict = field(default_factory=dict)  # ResumeProfile.dict()
    jd: dict = field(default_factory=dict)      # JDProfile.dict()


class State(TypedDict, total=False):
    # inputs for a turn
    user_text: str | None
    speech_secs: float
    pause_secs: float
    longest_pause: float
    now: float
    # progress
    started_at: float
    stage: str
    stage_started_at: float
    stage_questions: int
    depth: int
    current_question: str
    asked_ids: list[str]
    resume_cursor: int
    history: list[dict]
    signal: dict
    action: str
    next_stage: str
    scripted: str | None
    directive: str
    wrap_asked: bool
    done: bool


def build_graph(cfg: InterviewConfig, llm: LLMClient, bank: QuestionBank | None = None):
    bank = bank or JsonQuestionBank()
    persona = get_persona(cfg.persona_id, cfg.custom_persona)
    skills_all = sorted(set(cfg.resume.get("skills", [])) | set(cfg.jd.get("skills", [])))
    sys_base = system_prompt(persona, role=cfg.role, level=cfg.level, candidate=cfg.candidate_name,
                             resume_skills=cfg.resume.get("skills", []),
                             jd_skills=cfg.jd.get("skills", []), interview_type=cfg.interview_type)
    total_s = cfg.total_minutes * 60
    stages = policy.TYPE_STAGES.get(cfg.interview_type, policy.STAGES)

    # ---------------------------------------------------------------- nodes
    def analyze(state: State) -> State:
        text = state.get("user_text")
        if not text:
            return {"signal": {"ramble": False, "vague": False, "no_answer": False, "words": 0}}
        sig = policy.analyze_answer(text)
        hist = list(state.get("history", []))
        hist.append({"role": "candidate", "text": text, "ts": state["now"], "stage": state.get("stage"),
                     "speech_secs": state.get("speech_secs", 0.0), "pause_secs": state.get("pause_secs", 0.0),
                     "longest_pause": state.get("longest_pause", 0.0),
                     **{k: sig[k] for k in ("words", "filler_ratio")}})
        return {"signal": sig, "history": hist}

    def _resume_question(state: State) -> str:
        hl = cfg.resume.get("highlights", [])
        i = state.get("resume_cursor", 0)
        if i < len(hl):
            return (f'Their resume mentions: "{hl[i]}". Use it only as a starting point. Ask ONE open question '
                    "about the underlying concept or a design decision: why they chose that approach, what "
                    "trade-offs or alternatives they considered, or how they would handle a related problem "
                    "(scale, failure, debugging). Do NOT ask for exact numbers, scores, counts, percentages, "
                    "ranks or dates, and do not quiz them on resume details they may not remember.")
        return ("Ask them to pick a project they know well and explain one technical decision they made "
                "and why, in plain words.")

    def _pick(state: State, stage: str) -> tuple[str, dict]:
        """Return (question_text, state_updates) for a *new* question in `stage`."""
        if stage == "resume":
            return _resume_question(state), {"resume_cursor": state.get("resume_cursor", 0) + 1}
        if stage in ("technical", "behavioral"):
            q = bank.pick(stage=stage, role=cfg.role, level=cfg.level, skills=skills_all,
                          exclude=set(state.get("asked_ids", [])))
            if q:
                return q["text"], {"asked_ids": [*state.get("asked_ids", []), q["id"]]}
            if stage == "technical" and cfg.interview_type == "system_design":
                return "Ask them to design a system relevant to the role: requirements, components, scaling and trade-offs."
            return ("Ask a relevant technical question about their strongest skill." if stage == "technical"
                    else "Ask about a time they handled a difficult situation at work."), {}
        if stage == "wrapup":
            return "Ask if they have any questions for you before you finish.", {}
        return "", {}

    def plan(state: State) -> State:
        now = state["now"]
        if not state.get("started_at"):  # first call: scripted opening
            name = persona["name"]
            greet = (f"Hi {cfg.candidate_name}, I'm {name}. Thanks for joining. We'll spend about "
                     f"{int(cfg.total_minutes)} minutes on your background and a few {cfg.role} questions. "
                     "To start, tell me a bit about yourself and what you're looking for in this role.")
            return {"started_at": now, "stage": "intro", "stage_started_at": now, "stage_questions": 1,
                    "depth": 0, "action": "open", "scripted": greet, "current_question": "intro",
                    "history": state.get("history", []), "asked_ids": [], "resume_cursor": 0,
                    "wrap_asked": False, "done": False}

        d = policy.decide(
            stage=state["stage"], now=now, started_at=state["started_at"],
            stage_started_at=state["stage_started_at"], total_seconds=total_s,
            stage_questions=state.get("stage_questions", 0), depth=state.get("depth", 0),
            signal=state["signal"], probe_depth=persona["probe_depth"],
            wrap_asked=state.get("wrap_asked", False), stages=stages)
        action, stage = d["action"], d["next_stage"]
        upd: State = {"action": action, "depth": d["depth"], "scripted": None}
        cq = state.get("current_question", "")

        if action == "close":
            upd.update(scripted=f"Thanks, {cfg.candidate_name}. That's all the time we have. "
                                "You'll get your feedback report shortly. Good luck!", done=True)
        elif action in ("ask", "transition"):
            new_stage = stage != state["stage"]
            q, extra = _pick(state, stage)
            upd.update(extra)
            upd.update(stage=stage, current_question=q,
                       stage_started_at=now if new_stage else state["stage_started_at"],
                       stage_questions=1 if new_stage else state.get("stage_questions", 0) + 1)
            if stage == "wrapup":
                upd["wrap_asked"] = True
            lead = (f"First, briefly tell them you're moving on to the {stage} part. " if new_stage else "")
            if state.get("signal", {}).get("gave_up"):
                lead += ("The candidate could not answer the last question. Say 'No problem.' (nothing more about it), "
                         "then switch to a different, easier, concept-oriented or scenario-based question. ")
            upd["directive"] = f"{lead}Now ask this, in your own words: {q}"
        elif action == "follow_up":
            upd["directive"] = (
                f"The candidate's last answer was {'vague' if state['signal'].get('vague') else 'incomplete'}. "
                f"This is follow-up level {d['depth']}. Acknowledge neutrally in at most four words, then ask "
                f"ONE follow-up about their reasoning: why that approach, what alternative they considered, "
                f"what could go wrong, or how it works conceptually. Never ask for exact numbers, counts, "
                f"percentages, scores or other figures they might not remember. Original question: {cq}")
        elif action == "redirect":
            upd["directive"] = (
                "The candidate is rambling. Politely cut in, summarise their point in under ten words, and ask "
                f"them to answer the core of this in thirty seconds: {cq}")
        logger.debug(f"plan: stage={upd.get('stage', state['stage'])} action={action} depth={d['depth']}")
        return upd

    async def respond(state: State) -> State:
        write = get_stream_writer()
        hist = list(state.get("history", []))
        chunks: list[str] = []

        if state.get("scripted"):
            text = state["scripted"]
            write(text)
            chunks.append(text)
        else:
            msgs = [{"role": "system", "content": f"{sys_base}\nINSTRUCTION FOR THIS TURN: {state['directive']}"}]
            for h in hist[-8:]:
                msgs.append({"role": "assistant" if h["role"] == "interviewer" else "user", "content": h["text"]})
            if msgs[-1]["role"] != "user":
                msgs.append({"role": "user", "content": "(continue)"})
            try:
                async for tok in llm.stream(msgs):
                    chunks.append(tok)
                    write(tok)
            except Exception as e:  # noqa: BLE001 - never leave the candidate in silence
                logger.error(f"respond failed: {e}")
                if not chunks:
                    chunks.append(FALLBACK_LINE)
                    write(FALLBACK_LINE)
                    # do not advance the interview on a failed turn
                    return {"history": hist, "action": "retry"}

        full = "".join(chunks).strip()
        hist.append({"role": "interviewer", "text": full, "ts": time.time(), "stage": state.get("stage")})
        return {"history": hist}

    g = StateGraph(State)
    g.add_node("analyze", analyze)
    g.add_node("plan", plan)
    g.add_node("respond", respond)
    g.add_edge(START, "analyze")
    g.add_edge("analyze", "plan")
    g.add_edge("plan", "respond")
    g.add_edge("respond", END)
    return g.compile(checkpointer=MemorySaver())


class InterviewSession:
    """Thin runtime wrapper: one instance per call."""

    def __init__(self, session_id: str, cfg: InterviewConfig, llm: LLMClient,
                 bank: QuestionBank | None = None):
        self.cfg = cfg
        self._graph = build_graph(cfg, llm, bank)
        self._rc = {"configurable": {"thread_id": session_id}}

    async def turn(self, user_text: str | None, speech_secs: float = 0.0,
                   pause_secs: float = 0.0, longest_pause: float = 0.0) -> AsyncIterator[str]:
        """Stream the interviewer's reply tokens. `None` starts the interview."""
        inp = {"user_text": user_text, "speech_secs": speech_secs, "pause_secs": pause_secs,
               "longest_pause": longest_pause, "now": time.time()}
        async for chunk in self._graph.astream(inp, self._rc, stream_mode="custom"):
            yield chunk

    async def snapshot(self) -> dict:
        return dict((await self._graph.aget_state(self._rc)).values)

    @property
    def tag(self) -> str:
        return self.cfg.persona_id
