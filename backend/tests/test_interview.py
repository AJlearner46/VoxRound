import asyncio

from app.interview import graph as G
from app.interview.extract import parse_jd, parse_resume

RESUME = """Jane Doe
Experience
- Reduced API p95 latency by 40% by introducing Redis caching in a FastAPI service
- Built a Kafka based pipeline processing 2M events/day
Skills
Python, SQL, Docker, AWS
Projects
Voice Bot
"""


class FakeLLM:
    def __init__(self): self.calls = []
    async def stream(self, messages, **kw):
        self.calls.append(messages[0]["content"])
        for t in ["Okay. ", "How exactly?"]:
            yield t


def test_extract():
    r = parse_resume(RESUME)
    assert {"python", "redis", "kafka", "docker"} <= set(r.skills)
    assert any("40%" in h for h in r.highlights)
    assert parse_jd("Backend Engineer\nNeed Python, Kubernetes").skills == ["python", "kubernetes"]


def test_full_interview_flow():
    cfg = G.InterviewConfig(role="backend", level="mid", total_minutes=10,
                            resume=parse_resume(RESUME).dict(), jd=parse_jd("Python Redis").dict())
    llm = FakeLLM()
    s = G.InterviewSession("t1", cfg, llm)
    clock = {"t": 1000.0}
    G.time.time = lambda: clock["t"]  # deterministic time

    async def say(text):
        out = "".join([c async for c in s.turn(text)])
        return out, await s.snapshot()

    async def run():
        out, st = await say(None)
        assert "Alex" in out and st["stage"] == "intro" and not llm.calls  # scripted opening, no LLM
        stages = [st["stage"]]
        long_answer = "I reduced latency by 40% because we added a cache with a timeout and retry, tested it and deployed with monitoring " * 2
        for _ in range(30):
            clock["t"] += 40
            out, st = await say(long_answer)
            if st["stage"] != stages[-1]: stages.append(st["stage"])
            if st.get("done"): break
        assert stages == ["intro", "resume", "technical", "behavioral", "wrapup"], stages
        assert st["done"] and "feedback report" in out
        # vague answer triggers a follow-up
    asyncio.run(run())


def test_vague_answer_probes_and_ramble_redirects():
    cfg = G.InterviewConfig(total_minutes=20)
    llm = FakeLLM()
    s = G.InterviewSession("t2", cfg, llm)
    G.time.time = lambda: 5000.0

    async def run():
        async for _ in s.turn(None): pass
        async for _ in s.turn("I am a developer with experience in many areas of software, and I like building products and learning every day and working with teams " * 1): pass
        async for _ in s.turn("It was good."): pass  # now in resume stage, vague -> follow_up
        assert (await s.snapshot())["action"] == "follow_up"
        async for _ in s.turn("word " * 200): pass
        assert (await s.snapshot())["action"] == "redirect"
    asyncio.run(run())
