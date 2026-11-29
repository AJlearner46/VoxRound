"""Test harness: isolated SQLite file per test, real Secure cookies (https base URL), no network."""
import os
import tempfile

os.environ.setdefault("JWT_SECRET", "test-secret-test-secret-test-secret-123456")
os.environ.setdefault("GROQ_API_KEY", "")
_tmp = tempfile.mkdtemp()
os.environ["DB_PATH"] = os.path.join(_tmp, "boot.db")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.auth import ratelimit  # noqa: E402
from app.auth.email import set_email_provider  # noqa: E402
from app.config import settings  # noqa: E402


class CaptureEmail:
    def __init__(self):
        self.sent: list[tuple[str, str]] = []

    async def send_password_reset(self, to, link):
        self.sent.append((to, link))


@pytest.fixture()
def email():
    cap = CaptureEmail()
    set_email_provider(cap)
    return cap


@pytest.fixture()
def client(tmp_path, email):
    settings.db_path = str(tmp_path / "t.db")
    settings.rate_limit_enabled = True
    ratelimit.reset()
    from app.main import app
    with TestClient(app, base_url="https://testserver") as c:
        yield c


def signup(client, email="a@example.com", password="correct horse battery", name="Ann"):
    r = client.post("/auth/register", json={"email": email, "password": password, "name": name})
    assert r.status_code == 201, r.text
    return r.json()


def auth(token):
    return {"Authorization": f"Bearer {token}"}
