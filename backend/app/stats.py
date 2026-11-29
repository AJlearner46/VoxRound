"""Dashboard numbers derived from a user's finished sessions. Pure functions over decoded rows."""
from __future__ import annotations

from statistics import mean

DIM_LABEL = {
    "communication": "Communication", "technical_depth": "Technical depth", "problem_solving": "Problem solving",
    "ownership_impact": "Ownership & impact", "role_fit": "Role fit",
}


def _scored(sessions: list[dict]) -> list[dict]:
    """Completed sessions with a rubric, oldest first."""
    rows = [s for s in sessions if s["status"] == "completed" and (s.get("report") or {}).get("rubric")]
    return sorted(rows, key=lambda s: s["created_at"])


def compute(sessions: list[dict]) -> dict:
    scored = _scored(sessions)
    done = [s for s in sessions if s["status"] in ("completed", "eval_failed")]
    minutes = sum(s.get("minutes_used") or s["config"].get("minutes", 0) for s in done)
    scores = [s["report"]["overall_100"] if s["report"].get("overall_100") is not None
              else round(s["report"]["overall"] * 20) for s in scored]

    readiness = None
    if scores:
        recent = scores[-5:]
        weights = range(1, len(recent) + 1)  # newer sessions count more
        readiness = round(sum(w * v for w, v in zip(weights, recent)) / sum(weights))

    def dim_series(dim: str) -> list[float]:
        return [s["report"]["rubric"][dim]["score"] * 20 for s in scored if dim in s["report"]["rubric"]]

    most_improved = None
    best = 0.0
    for dim in DIM_LABEL:
        ser = dim_series(dim)
        if len(ser) >= 2 and ser[-1] - ser[0] > best:
            best, most_improved = ser[-1] - ser[0], dim

    weakest = None
    if scored:
        recent = scored[-3:]
        avgs = {d: mean(s["report"]["rubric"][d]["score"] for s in recent if d in s["report"]["rubric"])
                for d in DIM_LABEL if any(d in s["report"]["rubric"] for s in recent)}
        weakest = min(avgs, key=avgs.get) if avgs else None

    last = sessions[0] if sessions else None  # sessions arrive newest-first
    rec = None
    if weakest and last:
        cfg = last["config"]
        rec = {"dimension": weakest, "label": DIM_LABEL[weakest], "role": cfg.get("role"), "level": cfg.get("level"),
               "interview_type": cfg.get("interview_type", "mixed"), "minutes": 15,
               "reason": f"Your {DIM_LABEL[weakest].lower()} scored lowest recently. A focused 15-minute drill is the fastest fix."}

    return {
        "interviews": len(done), "minutes": minutes,
        "avg_score": round(mean(scores)) if scores else None,
        "readiness": readiness, "trend": scores[-10:],
        "most_improved": ({"dimension": most_improved, "label": DIM_LABEL[most_improved], "delta": round(best)}
                          if most_improved else None),
        "weakest": ({"dimension": weakest, "label": DIM_LABEL[weakest]} if weakest else None),
        "recommended": rec,
        "last_session_id": last["id"] if last else None,
    }
