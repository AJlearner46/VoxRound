"""Drives the real Pipecat pipeline (aggregators + our processor) with synthetic frames."""
import asyncio

from pipecat.frames.frames import (EndFrame, Frame, LLMContextFrame, LLMFullResponseEndFrame,
                                   LLMFullResponseStartFrame, TextFrame)
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineWorker
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.workers.runner import WorkerRunner

from app.interview.graph import InterviewConfig, InterviewSession
from app.voice.processor import InterviewerProcessor


class FakeLLM:
    async def stream(self, messages, **kw):
        for t in ["Okay. ", "How exactly did you ", "do that?"]:
            yield t


class Capture(FrameProcessor):
    def __init__(self): super().__init__(); self.frames = []
    async def process_frame(self, frame: Frame, direction):
        await super().process_frame(frame, direction)
        self.frames.append(frame)
        await self.push_frame(frame, direction)


def test_processor_streams_graph_tokens():
    async def run():
        sess = InterviewSession("p1", InterviewConfig(total_minutes=10), FakeLLM())
        proc, cap = InterviewerProcessor(sess), Capture()
        worker = PipelineWorker(Pipeline([proc, cap]))
        runner = WorkerRunner(handle_sigint=False)
        await runner.add_workers(worker)

        async def drive():
            await asyncio.sleep(0.5)
            await proc.start_interview()
            ctx = LLMContext([{"role": "user", "content": "I build backend services in python."}])
            await worker.queue_frame(LLMContextFrame(ctx))
            await asyncio.sleep(1.0)
            await worker.queue_frame(EndFrame())
        asyncio.create_task(drive())
        await asyncio.wait_for(runner.run(auto_end=True), 30)
        return cap.frames

    frames = asyncio.run(run())
    text = [f.text for f in frames if isinstance(f, TextFrame)]
    starts = sum(isinstance(f, LLMFullResponseStartFrame) for f in frames)
    ends = sum(isinstance(f, LLMFullResponseEndFrame) for f in frames)
    assert starts == ends == 2, (starts, ends)
    assert "Hi there, I'm Alex" in text[0]           # scripted opening
    assert "".join(text[1:]).strip().endswith("do that?")  # streamed LLM turn
