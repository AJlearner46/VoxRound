"""Speech analytics computed with plain arithmetic on the transcript + VAD timings.
No LLM, so it is free, instant, and perfectly repeatable."""
from __future__ import annotations

import re
from collections import Counter
from statistics import mean

from app.interview.policy import FILLERS


def speech_metrics(history: list[dict]) -> dict:
    turns = [h for h in history if h["role"] == "candidate"]
    if not turns:
        return {"turns": 0}
    words = sum(t.get("words", 0) for t in turns)
    speech = sum(t.get("speech_secs", 0.0) for t in turns)
    pauses = sum(t.get("pause_secs", 0.0) for t in turns)

    fillers: Counter[str] = Counter()
    for t in turns:
        low = t["text"].lower()
        for f in FILLERS:
            n = len(re.findall(rf"\b{re.escape(f)}\b", low))
            if n:
                fillers[f] += n
    filler_total = sum(fillers.values())

    wpm_per_turn = [round(t["words"] / (t["speech_secs"] / 60), 1)
                    for t in turns if t.get("speech_secs", 0) > 2 and t.get("words", 0) > 5]
    return {
        "turns": len(turns),
        "total_words": words,
        "avg_words_per_answer": round(words / len(turns), 1),
        "wpm": round(words / (speech / 60), 1) if speech > 2 else None,
        "wpm_by_turn": wpm_per_turn,
        "wpm_assessment": _wpm_label(mean(wpm_per_turn)) if wpm_per_turn else None,
        "filler_total": filler_total,
        "filler_per_100_words": round(100 * filler_total / words, 1) if words else 0,
        "fillers": dict(fillers.most_common(5)),
        "thinking_pause_secs": round(pauses, 1),
        "longest_pause_secs": round(max((t.get("longest_pause", 0.0) for t in turns), default=0.0), 1),
        "talk_ratio": _talk_ratio(history),
        "long_answers": sum(1 for t in turns if t.get("words", 0) > 170),
        "one_liners": sum(1 for t in turns if t.get("words", 0) < 12),
    }


def _wpm_label(w: float) -> str:
    if w < 110:
        return "slow"
    if w > 170:
        return "fast"
    return "good pace"


def _talk_ratio(history: list[dict]) -> dict | None:
    """Share of spoken words: candidate vs interviewer (word counts, so no audio is needed)."""
    me = sum(len(h["text"].split()) for h in history if h["role"] == "candidate")
    bot = sum(len(h["text"].split()) for h in history if h["role"] == "interviewer")
    total = me + bot
    return {"you": round(100 * me / total), "interviewer": round(100 * bot / total)} if total else None
