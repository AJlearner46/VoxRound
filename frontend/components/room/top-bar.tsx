"use client";
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { clock } from "@/lib/format";
import { STAGE_LABEL, type Stage } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { CallPhase, LatencyInfo } from "./use-interview-call";

export function StageTrack({ stages, current, done }: { stages: string[]; current: string | null; done: string[] }) {
  const curIdx = Math.max(0, current ? stages.indexOf(current) : 0);
  return (
    <ol aria-label="Interview stages" className="flex items-center gap-1">
      {stages.map((s, i) => {
        const isCurrent = i === curIdx && !(done.includes(s) && s === "wrapup");
        const isDone = done.includes(s) || i < curIdx;
        const label = STAGE_LABEL[s as Stage] ?? s;
        return (
          <li key={s} aria-current={isCurrent ? "step" : undefined} className="flex items-center gap-1">
            <span
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium transition-colors duration-300",
                isCurrent
                  ? "border-border-strong bg-white/[0.08] text-fg"
                  : isDone
                    ? "border-transparent text-fg-2"
                    : "border-transparent text-fg-3",
              )}
            >
              {isDone && !isCurrent ? (
                <Check aria-hidden className="size-3" />
              ) : (
                <span aria-hidden className={cn("size-1.5 rounded-full", isCurrent ? "bg-fg" : "bg-fg-3/60")} />
              )}
              <span className={cn(!isCurrent && "hidden md:inline")}>{label}</span>
              <span className="sr-only">{isCurrent ? ", current stage" : isDone ? ", completed" : ""}</span>
            </span>
            {i < stages.length - 1 && <span aria-hidden className={cn("hidden h-px w-4 sm:block", isDone ? "bg-fg-3" : "bg-border-strong")} />}
          </li>
        );
      })}
    </ol>
  );
}

/** Counts down from the booked minutes once the call is live. Owns its 1s tick so nothing else re-renders. */
export function Countdown({ startedAt, totalSeconds }: { startedAt: number | null; totalSeconds: number }) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  const remaining = startedAt === null ? totalSeconds : Math.max(0, totalSeconds - (now - startedAt) / 1000);
  const warn = startedAt !== null && remaining <= 60;
  return (
    <span
      role="timer"
      aria-label={`Time remaining ${clock(remaining)}`}
      className={cn("font-mono text-[18px] font-medium tnum tracking-tight transition-colors duration-300", warn ? "text-warning" : startedAt === null ? "text-fg-3" : "text-fg")}
    >
      {clock(remaining)}
    </span>
  );
}

export function LatencyIndicator({ latency, phase }: { latency: LatencyInfo; phase: CallPhase }) {
  const offline = phase === "reconnecting" || phase === "failed";
  const connecting = phase === "connecting" || phase === "prestart";
  const ms = latency.median;
  const level = offline ? "bad" : ms === null ? "idle" : ms > 3000 ? "bad" : ms > 1500 ? "warn" : "ok";
  const dot = { ok: "bg-success", warn: "bg-warning", bad: "bg-danger", idle: "bg-fg-3" }[level];
  const text = offline ? (phase === "failed" ? "Offline" : "Reconnecting") : connecting ? "Connecting" : null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          aria-label={
            offline ? "Connection lost" : ms === null ? "Response time not measured yet" : `Typical response time ${ms} milliseconds`
          }
          className="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-white/[0.03] px-3 text-[12px] text-fg-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden className={cn("size-1.5 rounded-full", dot, level === "bad" && "animate-pulse")} />
          {text ? (
            <span>{text}</span>
          ) : (
            <span className="font-mono tnum">{ms === null ? "—" : `${ms}ms`}</span>
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {offline
          ? "The connection dropped."
          : `Response time: how long the interviewer takes to start speaking after you stop. ${ms === null ? "Measured after your first answer." : `Median${latency.last !== null ? `, last ${latency.last}ms` : ""}.`}`}
      </TooltipContent>
    </Tooltip>
  );
}
