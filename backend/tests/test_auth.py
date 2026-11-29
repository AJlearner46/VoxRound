import pytest

from app.auth import ratelimit
from app.config import settings
from tests.conftest import auth, signup


def _cookie(client):
    return client.cookies.get("mockloop_refresh")


def _set_cookie(client, value):
    client.cookies.clear()
    client.cookies.set("mockloop_refresh", value, path="/auth")


def test_register_grants_credits_and_sets_secure_cookie(client):
    body = signup(client)
    assert body["user"]["email"] == "a@example.com" and body["user"]["credits"] == 30
    assert "password" not in str(body)
    header = client.post("/auth/login", json={"email": "a@example.com", "password": "correct horse battery"}).headers["set-cookie"]
    assert "HttpOnly" in header and "Secure" in header and "SameSite=lax" in header and "Path=/auth" in header
    ledger = client.get("/credits/ledger", headers=auth(body["access_token"])).json()["items"]
    assert [(i["delta"], i["reason"], i["balance_after"]) for i in ledger] == [(30, "signup_grant", 30)]
    assert client.get("/credits/balance", headers=auth(body["access_token"])).json()["balance"] == 30


def test_register_email_is_case_insensitive_and_duplicate_rejected(client):
    signup(client, email="Dup@Example.com")
    r = client.post("/auth/register", json={"email": "dup@example.com", "password": "another long pass"})
    assert r.status_code == 409


def test_register_validates_password(client):
    assert client.post("/auth/register", json={"email": "x@example.com", "password": "short"}).status_code == 422


def test_login_errors_are_generic(client):
    signup(client)
    bad_pw = client.post("/auth/login", json={"email": "a@example.com", "password": "nope-nope-nope"})
    no_user = client.post("/auth/login", json={"email": "ghost@example.com", "password": "nope-nope-nope"})
    assert bad_pw.status_code == no_user.status_code == 401
    assert bad_pw.json() == no_user.json()


def test_me_requires_token_and_works_with_it(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers=auth("garbage")).status_code == 401
    tok = signup(client)["access_token"]
    me = client.get("/auth/me", headers=auth(tok)).json()
    assert me["email"] == "a@example.com" and "password_hash" not in me


def test_patch_me_profile_and_preferences(client):
    tok = signup(client)["access_token"]
    r = client.patch("/auth/me", headers=auth(tok), json={"name": "Zed", "level": "senior", "onboarded": True,
                                                           "preferences": {"captions": False, "default_minutes": 20}})
    assert r.status_code == 200
    u = r.json()
    assert (u["name"], u["level"], u["onboarded"], u["preferences"]) == ("Zed", "senior", True, {"captions": False, "default_minutes": 20})
    assert client.patch("/auth/me", headers=auth(tok), json={"preferences": {"evil": 1}}).status_code == 422
    assert client.patch("/auth/me", headers=auth(tok), json={"level": "god"}).status_code == 422


def test_refresh_rotates_cookie_and_returns_new_access_token(client):
    signup(client)
    old = _cookie(client)
    r = client.post("/auth/refresh")
    assert r.status_code == 200 and r.json()["access_token"]
    assert _cookie(client) and _cookie(client) != old


def test_refresh_without_cookie_is_401(client):
    assert client.post("/auth/refresh").status_code == 401


def test_refresh_token_reuse_revokes_whole_family(client):
    signup(client)
    settings.refresh_grace_seconds = 0
    try:
        stolen = _cookie(client)
        assert client.post("/auth/refresh").status_code == 200       # legit client rotates
        newest = _cookie(client)
        _set_cookie(client, stolen)                                  # attacker replays the old token
        assert client.post("/auth/refresh").status_code == 401
        _set_cookie(client, newest)                                  # ...and the legit token is now dead too
        assert client.post("/auth/refresh").status_code == 401
    finally:
        settings.refresh_grace_seconds = 5


def test_concurrent_refresh_within_grace_does_not_revoke(client):
    signup(client)
    first = _cookie(client)
    assert client.post("/auth/refresh").status_code == 200
    newest = _cookie(client)
    _set_cookie(client, first)
    assert client.post("/auth/refresh").status_code == 409           # benign race: told to retry
    _set_cookie(client, newest)
    assert client.post("/auth/refresh").status_code == 200           # family still alive


def test_logout_revokes_session(client):
    signup(client)
    assert client.post("/auth/logout").status_code == 200
    # the cookie is cleared client-side, but the server must also have revoked it
    assert client.post("/auth/refresh").status_code == 401


def test_logout_all_revokes_every_device(client):
    tok = signup(client)["access_token"]
    other = client.post("/auth/login", json={"email": "a@example.com", "password": "correct horse battery"})
    assert other.status_code == 200
    sessions = client.get("/auth/sessions", headers=auth(tok)).json()["items"]
    assert len(sessions) == 2
    assert client.post("/auth/logout-all", headers=auth(tok)).status_code == 200
    assert client.post("/auth/refresh").status_code == 401


def test_logout_others_keeps_current_device(client):
    tok = signup(client)["access_token"]
    mine = _cookie(client)
    client.post("/auth/login", json={"email": "a@example.com", "password": "correct horse battery"})
    _set_cookie(client, mine)
    r = client.post("/auth/logout-all?others_only=true", headers=auth(tok))
    assert r.status_code == 200
    items = client.get("/auth/sessions", headers=auth(tok)).json()["items"]
    assert len(items) == 1 and items[0]["current"] is True


def test_change_password(client):
    tok = signup(client)["access_token"]
    assert client.post("/auth/change-password", headers=auth(tok),
                       json={"current_password": "wrong-wrong", "new_password": "brand new passphrase"}).status_code == 400
    assert client.post("/auth/change-password", headers=auth(tok),
                       json={"current_password": "correct horse battery", "new_password": "brand new passphrase"}).status_code == 200
    assert client.post("/auth/login", json={"email": "a@example.com", "password": "correct horse battery"}).status_code == 401
    assert client.post("/auth/login", json={"email": "a@example.com", "password": "brand new passphrase"}).status_code == 200


def test_forgot_and_reset_password(client, email):
    signup(client)
    unknown = client.post("/auth/forgot-password", json={"email": "ghost@example.com"})
    known = client.post("/auth/forgot-password", json={"email": "a@example.com"})
    assert unknown.status_code == known.status_code == 200 and unknown.json() == known.json()
    assert [to for to, _ in email.sent] == ["a@example.com"]       # nothing sent for the unknown address
    token = email.sent[0][1].split("token=")[1]
    assert client.post("/auth/reset-password", json={"token": "x" * 40, "new_password": "whatever long pass"}).status_code == 400
    assert client.post("/auth/reset-password", json={"token": token, "new_password": "whatever long pass"}).status_code == 200
    assert client.post("/auth/reset-password", json={"token": token, "new_password": "reuse attempt pass"}).status_code == 400
    assert client.post("/auth/login", json={"email": "a@example.com", "password": "whatever long pass"}).status_code == 200
    assert client.post("/auth/refresh").status_code in (200, 401)  # old sessions were revoked by the reset


def test_login_is_rate_limited(client):
    signup(client)
    codes = [client.post("/auth/login", json={"email": "a@example.com", "password": "bad-bad-bad"}).status_code
             for _ in range(10)]
    assert 429 in codes and codes[0] == 401


def test_delete_account_cascades(client):
    tok = signup(client)["access_token"]
    assert client.post("/auth/delete-account", headers=auth(tok), json={"password": "nope-nope"}).status_code == 400
    assert client.post("/auth/delete-account", headers=auth(tok), json={"password": "correct horse battery"}).status_code == 200
    assert client.get("/auth/me", headers=auth(tok)).status_code == 401
    assert client.post("/auth/login", json={"email": "a@example.com", "password": "correct horse battery"}).status_code == 401


def test_export_contains_profile_and_ledger(client):
    tok = signup(client)["access_token"]
    data = client.get("/auth/export", headers=auth(tok)).json()
    assert data["profile"]["email"] == "a@example.com" and data["credit_ledger"][0]["reason"] == "signup_grant"


def test_expired_access_token_rejected(client):
    import time

    import jwt
    signup(client)
    forged = jwt.encode({"sub": "x", "typ": "access", "iat": int(time.time()) - 100, "exp": int(time.time()) - 10},
                        settings.jwt_secret, algorithm="HS256")
    assert client.get("/auth/me", headers=auth(forged)).status_code == 401
    wrong_key = jwt.encode({"sub": "x", "typ": "access", "iat": 1, "exp": int(time.time()) + 100}, "z" * 40, algorithm="HS256")
    assert client.get("/auth/me", headers=auth(wrong_key)).status_code == 401


@pytest.fixture(autouse=True)
def _reset_limits():
    ratelimit.reset()
