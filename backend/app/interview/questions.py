"""Question bank retrieval. POC: tag/role/level scoring over a JSON file.

`QuestionBank` is the interface the graph depends on. Swapping in pgvector later means adding
a second implementation with the same `pick()` signature; nothing in the graph changes."""
from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Protocol

_DATA = Path(__file__).parent / "data" / "questions.json"


class QuestionBank(Protocol):
    def pick(self, *, stage: str, role: str, level: str, skills: list[str],
             exclude: set[str]) -> dict | None: ...


class JsonQuestionBank:
    def __init__(self, path: Path = _DATA):
        self.items: list[dict] = json.loads(path.read_text(encoding="utf-8"))

    def pick(self, *, stage: str, role: str, level: str, skills: list[str],
             exclude: set[str]) -> dict | None:
        skillset = set(skills)
        scored = []
        for q in self.items:
            if q["stage"] != stage or q["id"] in exclude:
                continue
            if "*" not in q["roles"] and role not in q["roles"]:
                continue
            if "*" not in q["levels"] and level not in q["levels"]:
                continue
            score = 2 * len(skillset & set(q["tags"])) + (1 if role in q["roles"] else 0)
            scored.append((score, random.random(), q))
        if not scored:
            return None
        scored.sort(key=lambda x: (-x[0], x[1]))
        return scored[0][2]
