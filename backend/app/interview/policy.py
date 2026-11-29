"""Pure, deterministic interview policy. No I/O, no LLM: this is what keeps the interviewer's
control flow fast, testable, and immune to prompt drift. The LLM only *phrases* what the
policy decided."""
from __future__ import annotations

import re

STAGES = ["intro", "resume", "technical", "behavioral", "wrapup"]
# share of total time and cap on questions per stage
BUDGET = {"intro": (0.08, 1), "resume": (0.27, 3), "technical": (0.35, 4),
          "behavioral": (0.22, 3), "wrapup": (0.08, 1)}
# follow-up levels required before moving on to a new question (persona can raise it)
MIN_DEPTH = {"intro": 0, "resume": 1, "technical": 2, "behavioral": 1, "wrapup": 0}
MAX_DEPTH = 2  # at most two follow-ups on one topic
RAMBLE_WORDS = 170

# Which stages an interview type visits (order preserved). Budgets are re-normalised over them.
TYPE_STAGES = {
    "mixed": STAGES,
    "technical": ["intro", "resume", "technical", "wrapup"],
    "system_design": ["intro", "resume", "technical", "wrapup"],
    "behavioral": ["intro", "resume", "behavioral", "wrapup"],
}

FILLERS = ("um", "uh", "erm", "like", "you know", "basically", "actually", "sort of", "kind of")
_CONCRETE = re.compile(r"\d|%|\b(because|so that|instead|trade-?off|latency|throughput|index|cache|"
                       r"queue|retry|timeout|metric|monitor|test|deploy|rollback)\b", re.I)


# Candidate can't recall / wants to skip / lacks experience: never push on the same point.
_GAVE_UP = re.compile(
    r"can'?t recall|cannot recall|don'?t recall|do not recall|don'?t remember|can'?t remember|"
    r"\bskip\b|conceptual|don'?t have (any )?experience|no experience|don'?t understand|"
    r"i don'?t know|no idea|not sure|sorry, i can'?t", re.I)


def analyze_answer(text: str) -> dict:
    words = re.findall(r"[A-Za-z0-9'%+#.-]+", text or "")
    n = len(words)
    low = (text or "").lower()
    filler_count = sum(len(re.findall(rf"\b{re.escape(f)}\b", low)) for f in FILLERS)
    concrete = len(_CONCRETE.findall(text or ""))
    return {
        "gave_up": bool(_GAVE_UP.search(low)),
        "words": n,
        "ramble": n > RAMBLE_WORDS,
        "vague": n < 18 or (n < 60 and concrete == 0),
        "no_answer": n < 4 or bool(re.search(r"\b(i don'?t know|no idea|not sure)\b", low)) and n < 12,
        "filler_ratio": round(filler_count / n, 3) if n else 0.0,
    }


def decide(*, stage: str, now: float, started_at: float, stage_started_at: float,
           total_seconds: float, stage_questions: int, depth: int, signal: dict,
           probe_depth: int, wrap_asked: bool, stages: list[str] | None = None) -> dict:
    """Return {'action', 'next_stage', 'depth'}.

    actions: ask (new question, same stage) | follow_up | redirect | transition | close
    """
    stages = stages or STAGES
    share, max_q = BUDGET[stage]
    share = share / sum(BUDGET[x][0] for x in stages)
    budget = share * total_seconds
    stage_elapsed = now - stage_started_at
    need_depth = min(MIN_DEPTH[stage], probe_depth)  # persona can lower, never raise, the bar
    over = stage_elapsed >= budget or stage_questions >= max_q
    hard_over = stage_elapsed >= 1.5 * budget
    total_over = now - started_at >= total_seconds

    if stage == "wrapup" and wrap_asked:
        return {"action": "close", "next_stage": stage, "depth": depth}
    if total_over and stage != "wrapup":
        return {"action": "transition", "next_stage": "wrapup", "depth": 0}
    if signal["ramble"] and depth < MAX_DEPTH:
        return {"action": "redirect", "next_stage": stage, "depth": depth + 1}
    if hard_over:
        return {"action": "transition", "next_stage": _next(stage, stages), "depth": 0}
    if signal.get("gave_up") and stage not in ("intro", "wrapup"):
        # Don't interrogate: drop the topic and ask something fresh (and easier / conceptual).
        if over:
            return {"action": "transition", "next_stage": _next(stage, stages), "depth": 0}
        return {"action": "ask", "next_stage": stage, "depth": 0}
    if (signal["vague"] or signal["no_answer"] or depth < need_depth) and depth < MAX_DEPTH \
            and stage not in ("intro", "wrapup"):
        return {"action": "follow_up", "next_stage": stage, "depth": depth + 1}
    if over:
        return {"action": "transition", "next_stage": _next(stage, stages), "depth": 0}
    return {"action": "ask", "next_stage": stage, "depth": 0}


def _next(stage: str, stages: list[str] | None = None) -> str:
    stages = stages or STAGES
    return stages[min(stages.index(stage) + 1, len(stages) - 1)]
