# VoxRound: voice mock interviewer

Pick a role + level, add your resume and a job description, and talk to an AI interviewer
(intro → resume deep-dive → technical → behavioral → wrap-up). Afterwards you get a rubric-scored
report, speaking analytics (pace, fillers, pauses, talk ratio), per-question feedback and stronger answers.

**Stack (free-tier / local):** Pipecat (SmallWebRTC, Silero VAD, Smart Turn v3) · LangGraph ·
Groq / Gemini / Ollama (LLM) · Groq Whisper / faster-whisper (STT) · Kokoro (TTS) · FastAPI · SQLite ·
Next.js 16 + Tailwind v4 + Radix + Framer Motion.

Accounts: email + password (argon2), 15-min access JWT in memory, rotating httpOnly refresh cookie with reuse
detection, per-user data, credits ledger (1 credit = 1 interview minute, 30 free on signup).

## Run it

```bash
# 1. backend  (Python 3.12)
cd backend
python -m venv .venv && .venv\Scripts\activate        # source .venv/bin/activate on mac/linux
pip install -r requirements.txt
cp .env.example .env     # set JWT_SECRET (required) and GROQ_API_KEY (free: console.groq.com)
python -c "import secrets;print(secrets.token_urlsafe(48))"   # → JWT_SECRET
uvicorn app.main:app --port 8000

# 2. frontend
cd frontend
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API=http://localhost:8000
npm run dev                         # http://localhost:3000
```

Sign up at `/signup`; a password-reset link is printed to the **backend console** (dev email provider).
Fully offline option: install Ollama, `ollama pull llama3.2:3b`, and pick *Ollama + faster-whisper + Kokoro* in the wizard.
First run downloads the Kokoro (~300 MB) and Whisper models.

Existing pre-auth databases are migrated automatically on startup; old anonymous sessions are parked in the
`sessions_legacy` table, not deleted.

## Checks
```bash
cd backend  && python -m pytest tests -q          # no keys/network needed
cd frontend && npx tsc --noEmit && npx eslint . && npm run build
```

## Routes
`/` landing · `/pricing` · `/docs` · `/legal/*` · `/login` `/signup` `/forgot-password` `/reset-password` · `/onboarding` ·
`/app` dashboard · `/app/new` wizard · `/app/room/:id` interview · `/app/session/:id` processing + report ·
`/app/history` · `/app/credits` · `/app/settings/:tab` · `/share/:token` (public read-only report).
`/dev/ui` (design-system gallery) exists in development only.

## Docs
- [docs/API.md](docs/API.md): endpoints, auth model, env vars, report shape, live-call events
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): design brief + tokens
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): pipeline, latency budget, failure handling, roadmap
- [docs/AGENTS.md](docs/AGENTS.md): context for coding agents / new contributors
