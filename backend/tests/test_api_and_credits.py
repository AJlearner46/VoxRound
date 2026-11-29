import asyncio
import json
import uuid

import pytest

from app.credits.service import InsufficientCredits, credits, minutes_for
from app.store import db
from tests.conftest import auth, signup

PROTECTED = [
    ("GET", "/api/options"), ("GET", "/api/sessions"), ("GET", "/api/sessions/abc"), ("GET", "/api/stats"),
    ("POST", "/api/sessions"), ("POST", "/api/extract"), ("POST", "/api/offer"), ("PATCH", "/api/offer"),
    ("DELETE", "/api/sessions/abc"), ("POST", "/api/sessions/delete"), ("POST", "/api/sessions/abc/share"),
    ("POST", "/api/sessions/abc/retry-evaluation"), ("GET", "/credits/balance"), ("GET", "/credits/ledger"),
    ("GET", "/auth/me"), ("PATCH", "/auth/me"), ("GET", "/auth/export"),
]


@pytest.mark.parametrize("method,path", PROTECTED)
def test_routes_require_a_token(client, method, path):
    assert client.request(method, path).status_code == 401


def test_public_routes_stay_public(client):
    assert client.get("/api/health").status_code == 200
    assert client.get("/share/doesnotexist").status_code == 404


def _make_session(user_id, status="completed", report=None):
    sid = uuid.uuid4().hex
    cfg = {"role": "backend", "level": "mid", "persona": "strict_senior", "minutes": 10, "interview_type": "mixed",
           "resume_profile": {}, "jd_profile": {}, "llm": {"provider": "groq", "model": "m"}}

    async def go():
        await db.create_session(sid, cfg, user_id)
        await db.update(sid, status=status, transcript=[{"role": "candidate", "text": "hi"}], report=report)
    asyncio.run(go())
    return sid


def test_cross_user_access_is_404_not_403(client):
    a = signup(client, "a@example.com")
    b = signup(client, "b@example.com")
    sid = _make_session(a["user"]["id"], report={"overall": 3.0, "rubric": {}})
    ha, hb = auth(a["access_token"]), auth(b["access_token"])

    assert client.get(f"/api/sessions/{sid}", headers=ha).status_code == 200
    for method, path in [("GET", f"/api/sessions/{sid}"), ("DELETE", f"/api/sessions/{sid}"),
                         ("POST", f"/api/sessions/{sid}/share"), ("POST", f"/api/sessions/{sid}/retry-evaluation")]:
        assert client.request(method, path, headers=hb).status_code == 404, (method, path)
    assert client.get("/api/sessions", headers=hb).json() == []
    assert [s["id"] for s in client.get("/api/sessions", headers=ha).json()] == [sid]
    # bulk delete cannot touch someone else's rows either
    assert client.post("/api/sessions/delete", headers=hb, json={"ids": [sid]}).json() == {"deleted": 0}
    assert client.get(f"/api/sessions/{sid}", headers=ha).status_code == 200


def test_offer_for_another_users_session_is_404(client):
    a = signup(client, "a@example.com")
    b = signup(client, "b@example.com")
    sid = _make_session(a["user"]["id"], status="created")
    r = client.post("/api/offer", headers=auth(b["access_token"]),
                    json={"sdp": "v=0", "type": "offer", "requestData": {"session_id": sid}})
    assert r.status_code == 404


def test_share_link_is_private_until_created_and_revocable(client):
    a = signup(client)
    sid = _make_session(a["user"]["id"], report={"overall": 4.0, "rubric": {"communication": {"score": 4}}})
    h = auth(a["access_token"])
    tok = client.post(f"/api/sessions/{sid}/share", headers=h).json()["token"]
    pub = client.get(f"/share/{tok}")
    assert pub.status_code == 200 and "transcript" not in pub.json()
    client.delete(f"/api/sessions/{sid}/share", headers=h)
    assert client.get(f"/share/{tok}").status_code == 404


def test_create_session_blocked_without_credits(client):
    a = signup(client)
    asyncio.run(db.run("UPDATE users SET credits=3 WHERE id=?", (a["user"]["id"],)))
    form = {"role": "backend", "level": "mid", "minutes": "10", "llm_provider": "groq", "llm_model": "m",
            "stt_provider": "x", "stt_model": "m", "tts_provider": "y", "tts_voice": "v"}
    r = client.post("/api/sessions", headers=auth(a["access_token"]), data=form)
    assert r.status_code == 402 and r.json()["detail"]["code"] == "insufficient_credits"


def test_extract_returns_profiles(client):
    a = signup(client)
    r = client.post("/api/extract", headers=auth(a["access_token"]),
                    data={"resume_text": "Built a Python FastAPI service on AWS that cut latency by 40%.",
                          "jd_text": "We need Kubernetes and Python."})
    assert r.status_code == 200
    assert "python" in r.json()["resume_profile"]["skills"] and "kubernetes" in r.json()["jd_profile"]["skills"]


def test_stats_empty_and_populated(client):
    a = signup(client)
    h = auth(a["access_token"])
    assert client.get("/api/stats", headers=h).json()["interviews"] == 0
    rubric = {"communication": {"score": 2}, "technical_depth": {"score": 4}}
    _make_session(a["user"]["id"], report={"overall": 3.0, "overall_100": 60, "rubric": rubric})
    s = client.get("/api/stats", headers=h).json()
    assert s["interviews"] == 1 and s["avg_score"] == 60 and s["weakest"]["dimension"] == "communication"


# ------------------------------------------------------------------ credits service
def test_charge_is_idempotent_and_refundable(client):
    a = signup(client)
    uid = a["user"]["id"]
    sid = _make_session(uid, status="live")
    assert asyncio.run(credits.charge_session(uid, sid, 12)) == 18
    assert asyncio.run(credits.charge_session(uid, sid, 12)) is None        # no double charge
    assert asyncio.run(credits.balance(uid)) == 18
    assert asyncio.run(credits.refund_session(uid, sid)) == 30
    assert asyncio.run(credits.refund_session(uid, sid)) is None            # no double refund
    ledger = asyncio.run(credits.ledger(uid))
    assert [(i["delta"], i["reason"]) for i in ledger] == [(12, "session_refund"), (-12, "session_charge"), (30, "signup_grant")]
    assert [i["balance_after"] for i in ledger] == [30, 18, 30]


def test_charge_never_goes_negative(client):
    a = signup(client)
    uid = a["user"]["id"]
    asyncio.run(db.run("UPDATE users SET credits=5 WHERE id=?", (uid,)))
    sid = _make_session(uid, status="live")
    assert asyncio.run(credits.charge_session(uid, sid, 20)) == 0
    assert asyncio.run(credits.ledger(uid))[0]["delta"] == -5


def test_insufficient_credits_blocks_start(client):
    a = signup(client)
    with pytest.raises(InsufficientCredits):
        asyncio.run(credits.ensure_can_start(a["user"]["id"], 31))
    asyncio.run(credits.ensure_can_start(a["user"]["id"], 30))


def test_grant_for_future_payments(client):
    a = signup(client)
    assert asyncio.run(credits.grant(a["user"]["id"], 60, "purchase:test:1")) == 90


def test_billable_minutes():
    assert minutes_for(5, 30) == 1 and minutes_for(61, 30) == 2 and minutes_for(99999, 15) == 15


def test_deleting_a_user_removes_sessions(client):
    a = signup(client)
    _make_session(a["user"]["id"])
    client.post("/auth/delete-account", headers=auth(a["access_token"]), json={"password": "correct horse battery"})
    rows = asyncio.run(db.run("SELECT COUNT(*) AS n FROM sessions", fetch="one"))
    assert rows["n"] == 0


def test_migration_parks_legacy_rows(tmp_path):
    import sqlite3

    from app.config import settings
    path = str(tmp_path / "legacy.db")
    c = sqlite3.connect(path)
    c.executescript("""CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL DEFAULT 'local',
        created_at REAL NOT NULL, status TEXT NOT NULL, config TEXT NOT NULL, transcript TEXT, report TEXT);
        INSERT INTO sessions VALUES('old','local',1,'completed','{}',NULL,NULL); PRAGMA user_version=1;""")
    c.commit()
    c.close()
    settings.db_path = path
    db.init()
    db.init()  # idempotent
    c = sqlite3.connect(path)
    assert c.execute("SELECT COUNT(*) FROM sessions_legacy").fetchone()[0] == 1
    assert c.execute("PRAGMA user_version").fetchone()[0] == 2
    assert json.loads('{}') == {}
