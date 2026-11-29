"""Rule-based resume / JD extraction. Zero LLM calls, runs in milliseconds, deterministic.

Hybrid upgrade path (see docs/ARCHITECTURE.md): run these rules first, and only call an LLM
for fields the rules left empty."""
from __future__ import annotations

import io
import re
from dataclasses import asdict, dataclass, field

# canonical name -> aliases (lowercase). Extend freely; this is the "knowledge" of the system.
SKILLS: dict[str, tuple[str, ...]] = {
    "python": ("python",), "java": ("java",), "javascript": ("javascript", "js"),
    "typescript": ("typescript", "ts"), "go": ("golang", "go lang"), "rust": ("rust",),
    "c++": ("c++", "cpp"), "sql": ("sql", "postgres", "postgresql", "mysql"),
    "nosql": ("mongodb", "dynamodb", "cassandra", "nosql"), "redis": ("redis",),
    "react": ("react", "reactjs", "react.js"), "nextjs": ("next.js", "nextjs"),
    "node": ("node.js", "nodejs", "node"), "fastapi": ("fastapi",), "django": ("django",),
    "flask": ("flask",), "spring": ("spring boot", "spring"),
    "docker": ("docker",), "kubernetes": ("kubernetes", "k8s"), "aws": ("aws", "amazon web services"),
    "gcp": ("gcp", "google cloud"), "azure": ("azure",), "terraform": ("terraform",),
    "ci/cd": ("ci/cd", "github actions", "jenkins", "gitlab ci"),
    "kafka": ("kafka",), "rabbitmq": ("rabbitmq",), "microservices": ("microservices",),
    "rest": ("rest", "restful", "rest api"), "graphql": ("graphql",), "grpc": ("grpc",),
    "machine learning": ("machine learning", "ml"), "deep learning": ("deep learning",),
    "pytorch": ("pytorch",), "tensorflow": ("tensorflow",), "nlp": ("nlp", "natural language"),
    "llm": ("llm", "llms", "large language model", "gpt", "langchain", "langgraph"),
    "rag": ("rag", "retrieval augmented", "retrieval-augmented", "vector database", "pgvector"),
    "spark": ("spark", "pyspark"), "airflow": ("airflow",), "pandas": ("pandas",),
    "system design": ("system design", "distributed systems"),
    "testing": ("pytest", "unit test", "jest", "tdd"), "git": ("git",), "linux": ("linux",),
}

_HEADERS = ("summary", "experience", "work experience", "projects", "skills", "education",
            "certifications", "achievements", "publications")
_ACTION = re.compile(r"\b(built|led|designed|developed|implemented|reduced|improved|increased|"
                     r"migrated|optimi[sz]ed|launched|scaled|automated|created|architected|"
                     r"deployed|owned|delivered)\b", re.I)
_METRIC = re.compile(r"(\d+(\.\d+)?\s?(%|x|ms|k|m|users|req|qps|rps|hours?|days?|crore|lakh))|\b\d{2,}\b", re.I)
_YEARS = re.compile(r"(\d{1,2})\+?\s*(?:years?|yrs?)", re.I)


@dataclass
class ResumeProfile:
    skills: list[str] = field(default_factory=list)
    highlights: list[str] = field(default_factory=list)   # bullets with action verb + metric
    projects: list[str] = field(default_factory=list)
    years_experience: int | None = None
    sections: list[str] = field(default_factory=list)

    def dict(self) -> dict:
        return asdict(self)


@dataclass
class JDProfile:
    skills: list[str] = field(default_factory=list)
    title: str = ""

    def dict(self) -> dict:
        return asdict(self)


def pdf_to_text(data: bytes) -> str:
    from pypdf import PdfReader
    return "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages)


def extract_skills(text: str) -> list[str]:
    low = text.lower()
    found = []
    for canon, aliases in SKILLS.items():
        for a in aliases:
            if re.search(rf"(?<![\w+#]){re.escape(a)}(?![\w+#])", low):
                found.append(canon)
                break
    return found


def _bullets(text: str) -> list[str]:
    lines = [re.sub(r"^[\s\-\*•·▪●]+", "", ln).strip() for ln in text.splitlines()]
    return [ln for ln in lines if 25 <= len(ln) <= 260]


def parse_resume(text: str) -> ResumeProfile:
    text = text or ""
    lower_lines = [ln.strip().lower().rstrip(":") for ln in text.splitlines()]
    sections = [h for h in _HEADERS if h in lower_lines]

    scored = []
    for b in _bullets(text):
        score = (2 if _ACTION.search(b) else 0) + (3 if _METRIC.search(b) else 0)
        if score >= 2:
            scored.append((score, b))
    scored.sort(key=lambda x: -x[0])  # stable: keeps document order within equal scores
    highlights = [b for _, b in scored[:8]]

    projects = []
    in_projects = False
    for ln in text.splitlines():
        s = ln.strip()
        if s.lower().rstrip(":") == "projects":
            in_projects = True
            continue
        if in_projects:
            if s.lower().rstrip(":") in _HEADERS:
                break
            if s and len(s) < 80 and not s.startswith(("-", "*", "•")):
                projects.append(s)
    years = [int(m.group(1)) for m in _YEARS.finditer(text)]
    return ResumeProfile(skills=extract_skills(text), highlights=highlights,
                         projects=projects[:5], years_experience=max(years) if years else None,
                         sections=sections)


def parse_jd(text: str) -> JDProfile:
    text = text or ""
    first = next((ln.strip() for ln in text.splitlines() if ln.strip()), "")
    return JDProfile(skills=extract_skills(text), title=first[:80])
