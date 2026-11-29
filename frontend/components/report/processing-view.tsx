"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check } from "lucide-react";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { GlassCard } from "@/components/primitives/glass-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EvalStep, SessionStatus } from "@/lib/types";

const STEPS: { id: Exclude<EvalStep, "done">; label: string; active: string }[] = [
  { id: "transcribing", label: "Transcribed your answers", active: "Transcribing your answers" },
  { id: "analytics", label: "Measured speech patterns", active: "Measuring speech patterns" },
  { id: "scoring", label: "Scored your answers", active: "Scoring answers" },
  { id: "feedback", label: "Wrote feedback", active: "Writing feedback" },
];

function stepIndex(step: EvalStep | null): number {
  if (step === "done") return STEPS.length;
  const i = STEPS.findIndex((s) => s.id === step);
  return i < 0 ? 0 : i;
}

export function ProcessingView({ step }: { step: EvalStep | null }) {
  const current = stepIndex(step);
  return (
    <div className="relative mx-auto flex max-w-xl flex-col items-center gap-10 py-10 text-center">
      <GlowBackdrop size={620} intensity={0.55} />
      <VoiceOrb state="thinking" size={156} label="Analyzing your interview" />
      <div className="flex flex-col gap-2">
        <SilverHeading as="h1" size="title">
          Analyzing your interview
        </SilverHeading>
        <p className="text-[14px] text-fg-2">
          This usually takes <span className="font-mono tnum text-fg">30 to 60</span> seconds.
        </p>
      </div>
      <GlassCard padding="md" className="w-full text-left">
        <ol className="flex flex-col gap-4" aria-live="polite">
          {STEPS.map((s, i) => {
            const done = i < current;
            const active = i === current;
            return (
              <li key={s.id} className={cn("flex items-center gap-3 text-[14px] transition-opacity duration-300", !done && !active && "opacity-40")} aria-current={active ? "step" : undefined}>
                <span
                  className={cn(
                    "relative inline-flex size-6 shrink-0 items-center justify-center rounded-full border",
                    done ? "border-ring/50 bg-accent/30 text-fg" : active ? "border-ring/60 text-fg" : "border-border-strong text-fg-3",
                  )}
                >
                  {done ? (
                    <Check className="size-3.5" aria-hidden />
                  ) : active ? (
                    <span className="size-2 animate-pulse rounded-full bg-[#A78BFA]" />
                  ) : null}
                </span>
                <span className={cn(active ? "text-fg" : done ? "text-fg-2" : "text-fg-3")}>
                  {done ? s.label : s.active}
                  {active && <span aria-hidden className="ml-0.5 animate-pulse">...</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </GlassCard>
      <div className="flex flex-col items-center gap-3">
        <p className="max-w-sm text-[13px] text-fg-3">
          You can leave. The report will show up in History with a Ready badge.
        </p>
        <Button asChild variant="ghost">
          <Link href="/app/history">
            Go to History
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </div>
  );
}

/** Terminal and edge states: eval_failed / failed / empty / live. */
export function StatusNotice({
  status,
  sessionId,
  retrying,
  error,
  onRetry,
}: {
  status: Extract<SessionStatus, "eval_failed" | "failed" | "empty" | "live" | "created">;
  sessionId: string;
  retrying?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  const copy = {
    eval_failed: {
      title: "Scoring didn't finish",
      body: "Something went wrong while scoring. Your transcript is saved, so nothing is lost. Retry scoring to generate the report.",
    },
    failed: {
      title: "We couldn't start this interview",
      body: "The interview failed to set up on our side. You were not charged.",
    },
    empty: {
      title: "No answers were recorded",
      body: "We didn't hear any answers, so there is nothing to score. You were only charged for time used. Try again with a quick mic check first.",
    },
    live: { title: "Interview in progress", body: "This interview is still running. Return to the room to continue." },
    created: { title: "Interview not started yet", body: "This interview was set up but hasn't begun. Join the room when you're ready." },
  }[status];
  const inRoom = status === "live" || status === "created";
  const isError = status === "eval_failed" || status === "failed";
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 py-16 text-center">
      <div className={cn(isError ? "opacity-50 saturate-50" : "opacity-80")}>
        <VoiceOrb state="idle" size={96} label="" />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="flex items-center justify-center gap-2 text-[22px] font-semibold tracking-[-0.03em] text-fg">
          {isError && <AlertTriangle className="size-5 text-danger" aria-hidden />}
          {copy.title}
        </h1>
        <p className="text-[14px] leading-relaxed text-fg-2">{copy.body}</p>
        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {status === "eval_failed" && (
          <Button onClick={onRetry} loading={retrying}>
            Retry scoring
          </Button>
        )}
        {inRoom && (
          <Button asChild>
            <Link href={`/app/room/${sessionId}`}>Back to the room</Link>
          </Button>
        )}
        {(status === "failed" || status === "empty") && (
          <Button asChild>
            <Link href="/app/new">Start a new interview</Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href="/app/history">History</Link>
        </Button>
      </div>
    </div>
  );
}
