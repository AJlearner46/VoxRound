"""HTTP API: auth, credits, session setup, provider catalog, WebRTC signalling, history/report.

Run:  uvicorn app.main:app --port 8000

Every route except /api/health, /auth/* (login-flow endpoints) and /share/{token} requires a valid
access token, and every user-owned resource is looked up by (id, user_id): another user's resource
is a 404, never a 403."""
from __future__ import annotations

import json
import secrets
import uuid
from contextlib import asynccontextmanager

from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pipecat.transports.smallwebrtc.request_handler import (
    SmallWebRTCPatchRequest,
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)
from pydantic import BaseModel, Field

from app import stats as stats_mod
from app.auth import ratelimit, security
from app.auth.deps import get_current_user
from app.auth.router import router as auth_router
from app.config import settings
from app.credits.router import router as credits_router
from app.credits.service import InsufficientCredits, credits
from app.interview.extract import parse_jd, parse_resume, pdf_to_text
from app.interview.persona import PERSONAS
from app.interview.policy import TYPE_STAGES
from app.providers import registry
from app.store import db
from app.voice.bot import icfg_from, run_bot, run_evaluation

ROLES = ["backend", "frontend", "fullstack", "data", "ml", "ai", "devops", "pm"]
LEVELS = ["junior", "mid", "senior", "staff"]
TYPES = list(TYPE_STAGES)
MAX_UPLOAD = 2 * 1024 * 1024
MAX_TEXT = 20_000
DONE = ("completed", "eval_failed", "failed", "empty")


@asynccontextmanager
async def lifespan(_: FastAPI):
    security.assert_configured()  # fail fast: refuse to boot without a JWT secret
    db.init()
    yield


app = FastAPI(title="VoxRound", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
                   allow_credentials=True, allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
                   allow_headers=["Authorization", "Content-Type"])
app.include_router(auth_router)
app.include_router(credits_router)
webrtc = SmallWebRTCRequestHandler()


@app.exception_handler(InsufficientCredits)
async def _no_credits(_: Request, e: InsufficientCredits):
    from fastapi.responses import JSONResponse
    return JSONResponse(status_code=402, content={
        "detail": {"code": "insufficient_credits", "needed": e.needed, "balance": e.balance,
                   "message": f"This interview needs {e.needed} credits; you have {e.balance}."}})


@app.get("/api/health")
async def health():
    return {"ok": True}


@app.get("/api/options")
async def options(_: dict = Depends(get_current_user)):
    """Everything the setup wizard needs; the dropdowns render straight from this."""
    return {"providers": registry.catalog(), "roles": ROLES, "levels": LEVELS, "types": TYPES,
            "personas": [{"id": k, "label": v["label"], "name": v["name"], "style": v["style"],
                          "difficulty": v.get("difficulty", 2), "tags": v.get("tags", []),
                          "tint": v.get("tint", "violet"), "voice": v.get("voice")}
                         for k, v in PERSONAS.items()],
            "minutes": [5, 10, 15, 20, 30],
            "stages": {t: s for t, s in TYPE_STAGES.items()},
            "credit_rule": "1 credit = 1 interview minute. Analysis is included. Unused minutes are never charged, "
                           "and a session that fails on our side is free."}


def _pick(kind: str, provider: str, model: str) -> dict:
    cat = {p["id"]: p for p in registry.catalog()[kind]}
    p = cat.get(provider)
    if not p or not p["available"]:
        raise HTTPException(400, f"{kind} provider '{provider}' is unavailable")
    if model not in p["models"]:
        raise HTTPException(400, f"unknown {kind} model '{model}'")
    return {"provider": provider, "model": model}


def _clean_list(v, *, max_items: int, max_len: int) -> list[str]:
    if not isinstance(v, list):
        raise HTTPException(400, "profile fields must be lists")
    return [str(x).strip()[:max_len] for x in v if str(x).strip()][:max_items]


def _load_profile(raw: str, base: dict, fields: dict[str, tuple[int, int]]) -> dict:
    """Merge a user-edited profile (from the wizard's chips) over the extracted one."""
    if not raw:
        return base
    try:
        edited = json.loads(raw)
    except ValueError:
        raise HTTPException(400, "invalid profile json") from None
    if not isinstance(edited, dict):
        raise HTTPException(400, "invalid profile json")
    out = dict(base)
    for k, (n, ln) in fields.items():
        if k in edited:
            out[k] = _clean_list(edited[k], max_items=n, max_len=ln)
    if isinstance(edited.get("years_experience"), int) and 0 <= edited["years_experience"] <= 60:
        out["years_experience"] = edited["years_experience"]
    if isinstance(edited.get("title"), str):
        out["title"] = edited["title"][:80]
    return out


async def _read_resume(resume_file: UploadFile | None, resume_text: str) -> str:
    if resume_file is not None and resume_file.filename:
        data = await resume_file.read(MAX_UPLOAD + 1)
        if len(data) > MAX_UPLOAD:
            raise HTTPException(413, "resume file too large (max 2 MB)")
        try:
            resume_text = pdf_to_text(data) if resume_file.filename.lower().endswith(".pdf") \
                else data.decode("utf-8", "ignore")
        except Exception:  # noqa: BLE001
            raise HTTPException(400, "could not read resume file") from None
    return resume_text[:MAX_TEXT]


@app.post("/api/extract")
async def extract(resume_text: str = Form(""), jd_text: str = Form(""), resume_file: UploadFile | None = File(None),
                  user: dict = Depends(get_current_user)):
    """Rule-based resume/JD extraction without creating a session (wizard step 2 preview)."""
    ratelimit.hit(f"extract:{user['id']}", 30, 600)
    text = await _read_resume(resume_file, resume_text)
    return {"resume_profile": parse_resume(text).dict(), "jd_profile": parse_jd(jd_text[:MAX_TEXT]).dict(),
            "chars": len(text)}


@app.post("/api/sessions")
async def create_session(
    role: str = Form(...), level: str = Form(...), persona: str = Form("strict_senior"),
    minutes: int = Form(15), candidate_name: str = Form(""), interview_type: str = Form("mixed"),
    llm_provider: str = Form(...), llm_model: str = Form(...),
    stt_provider: str = Form(...), stt_model: str = Form(...),
    tts_provider: str = Form(...), tts_voice: str = Form(...),
    resume_text: str = Form(""), jd_text: str = Form(""),
    resume_profile_json: str = Form(""), jd_profile_json: str = Form(""), focus_areas: str = Form(""),
    resume_file: UploadFile | None = File(None),
    user: dict = Depends(get_current_user),
):
    if role not in ROLES or level not in LEVELS or persona not in PERSONAS or not 3 <= minutes <= 45 \
            or interview_type not in TYPES:
        raise HTTPException(400, "invalid role/level/persona/minutes/type")
    await credits.ensure_can_start(user["id"], minutes)

    resume_text = await _read_resume(resume_file, resume_text)
    resume_profile = _load_profile(resume_profile_json, parse_resume(resume_text).dict(),
                                   {"skills": (60, 40), "highlights": (8, 260), "projects": (10, 80)})
    jd_profile = _load_profile(jd_profile_json, parse_jd(jd_text[:MAX_TEXT]).dict(), {"skills": (60, 40)})
    focus = [f.strip()[:40] for f in focus_areas.split(",") if f.strip()][:6]
    if focus:
        jd_profile["skills"] = list(dict.fromkeys([*jd_profile.get("skills", []), *focus]))
    cfg = {
        "role": role, "level": level, "persona": persona, "minutes": minutes, "interview_type": interview_type,
        "candidate_name": (candidate_name or user["name"])[:40].strip(), "focus_areas": focus,
        "llm": _pick("llm", llm_provider, llm_model), "stt": _pick("stt", stt_provider, stt_model),
        "tts": _pick("tts", tts_provider, tts_voice),
        "resume_profile": resume_profile, "jd_profile": jd_profile,
    }
    sid = uuid.uuid4().hex
    await db.create_session(sid, cfg, user["id"])
    return {"session_id": sid, "resume_profile": resume_profile, "jd_profile": jd_profile,
            "cost": minutes, "balance": await credits.balance(user["id"])}


@app.post("/api/offer")
async def offer(http: Request, background: BackgroundTasks, user: dict = Depends(get_current_user)):
    # Parse manually: the JS client sends camelCase `requestData`, which FastAPI's dataclass
    # binding would silently drop. from_dict accepts both spellings.
    try:
        request = SmallWebRTCRequest.from_dict(await http.json())
    except Exception:  # noqa: BLE001
        raise HTTPException(400, "invalid offer") from None
    sid = (request.request_data or {}).get("session_id")
    row = await db.get_session(sid, user["id"]) if isinstance(sid, str) else None
    if not row:
        raise HTTPException(404, "unknown session")
    if row["status"] != "created" and not request.pc_id:
        raise HTTPException(409, "session already started")
    if row["status"] == "created":
        await credits.ensure_can_start(user["id"], row["config"]["minutes"])

    async def on_connection(conn):
        background.add_task(run_bot, conn, sid, row["config"])

    return await webrtc.handle_web_request(request=request, webrtc_connection_callback=on_connection)


@app.patch("/api/offer")
async def ice(request: SmallWebRTCPatchRequest, _: dict = Depends(get_current_user)):
    await webrtc.handle_patch_request(request)
    return {"status": "success"}


def _summary(r: dict) -> dict:
    cfg, rep = r["config"], r["report"] or {}
    return {"id": r["id"], "created_at": r["created_at"], "status": r["status"],
            "role": cfg["role"], "level": cfg["level"], "interview_type": cfg.get("interview_type", "mixed"),
            "persona": cfg["persona"], "minutes": cfg["minutes"], "minutes_used": r.get("minutes_used"),
            "overall": rep.get("overall"), "overall_100": rep.get("overall_100"),
            "hiring_signal": rep.get("hiring_signal"), "step": (r.get("progress") or {}).get("step"),
            "rubric": {k: v["score"] for k, v in (rep.get("rubric") or {}).items()},
            "shared": bool(r.get("share_token"))}


@app.get("/api/sessions")
async def history(user: dict = Depends(get_current_user)):
    return [_summary(r) for r in await db.list_sessions(user["id"])]


@app.get("/api/stats")
async def stats(user: dict = Depends(get_current_user)):
    return stats_mod.compute(await db.list_sessions(user["id"]))


class DeleteIn(BaseModel):
    ids: list[str] = Field(min_length=1, max_length=200)


@app.post("/api/sessions/delete")
async def delete_many(body: DeleteIn, user: dict = Depends(get_current_user)):
    return {"deleted": await db.delete_sessions(user["id"], body.ids)}


async def _owned(sid: str, user: dict) -> dict:
    row = await db.get_session(sid, user["id"])
    if not row:
        raise HTTPException(404, "not found")
    return row


@app.get("/api/sessions/{sid}")
async def session_detail(sid: str, user: dict = Depends(get_current_user)):
    row = await _owned(sid, user)
    return {"id": sid, "status": row["status"], "created_at": row["created_at"], "config": row["config"],
            "transcript": row["transcript"], "report": row["report"], "step": (row["progress"] or {}).get("step"),
            "started_at": row["started_at"], "ended_at": row["ended_at"], "minutes_used": row["minutes_used"],
            "shared": bool(row["share_token"]), "share_token": row["share_token"]}


@app.delete("/api/sessions/{sid}")
async def delete_one(sid: str, user: dict = Depends(get_current_user)):
    await _owned(sid, user)
    await db.delete_sessions(user["id"], [sid])
    return {"ok": True}


@app.post("/api/sessions/{sid}/retry-evaluation")
async def retry_evaluation(sid: str, background: BackgroundTasks, user: dict = Depends(get_current_user)):
    row = await _owned(sid, user)
    if not row["transcript"] or row["status"] not in ("eval_failed", "completed"):
        raise HTTPException(409, "nothing to retry")
    ratelimit.hit(f"reeval:{user['id']}", 10, 600)
    cfg = row["config"]
    llm = registry.build_llm(cfg["llm"]["provider"], cfg["llm"]["model"])
    background.add_task(run_evaluation, sid, row["transcript"], icfg_from(cfg), llm)
    await db.update(sid, status="evaluating", progress={"step": "transcribing"})
    return {"ok": True}


@app.post("/api/sessions/{sid}/share")
async def share(sid: str, user: dict = Depends(get_current_user)):
    """Reports are private by default; this mints an unguessable read-only link."""
    row = await _owned(sid, user)
    if row["status"] != "completed":
        raise HTTPException(409, "report not ready")
    token = row["share_token"] or secrets.token_urlsafe(18)
    await db.update(sid, share_token=token)
    return {"token": token, "path": f"/share/{token}"}


@app.delete("/api/sessions/{sid}/share")
async def unshare(sid: str, user: dict = Depends(get_current_user)):
    await _owned(sid, user)
    await db.update(sid, share_token=None)
    return {"ok": True}


@app.get("/share/{token}")
async def shared_report(token: str, request: Request):
    """Public, read-only scorecard. No raw transcript, resume data or account details."""
    ratelimit.hit(f"share:{ratelimit.client_ip(request)}", 60, 60)
    row = await db.get_session_by_share(token)
    if not row or row["status"] != "completed":
        raise HTTPException(404, "not found")
    c = row["config"]
    return {"created_at": row["created_at"],
            "config": {k: c.get(k) for k in ("role", "level", "persona", "minutes", "interview_type")},
            "report": row["report"], "minutes_used": row["minutes_used"]}
