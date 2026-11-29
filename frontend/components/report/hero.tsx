"use client";
import * as React from "react";
import { Clock } from "lucide-react";
import { GlassCard } from "@/components/primitives/glass-card";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { Badge } from "@/components/ui/badge";
import { MonoNumber } from "@/components/primitives/mono-number";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { HiringSignal } from "@/lib/types";
import { SIGNALS, roleLabel, typeLabel } from "@/lib/report-utils";
import { ScoreRing } from "./score-ring";

export type ReportConfig = { role: string; level: string; persona: string; minutes: number; interview_type?: string };

/** Four-step silver to violet ramp: the active step is lit, the rest recede. No traffic lights. */
function SignalBand({ signal }: { signal: HiringSignal | null | undefined }) {
  const active = SIGNALS.findIndex((s) => s.id === signal);
  const fills = ["bg-[linear-gradient(90deg,#8B5CF6,#A78BFA)]", "bg-[linear-gradient(90deg,#7B5A9E,#8B5CF6)]", "bg-[#8E8E96]", "bg-[#5B5B63]"];
  return (
    <div className="flex flex-col gap-2" role="img" aria-label={active >= 0 ? `Hiring signal: ${SIGNALS[active].label}` : "Hiring signal unavailable"}>
      <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-3">Hiring signal</span>
      <div className="grid grid-cols-4 gap-1.5">
        {SIGNALS.map((s, i) => (
          <div key={s.id} className="flex flex-col gap-1.5">
            <div className={cn("h-1.5 rounded-full", i === active ? fills[i] : "bg-white/[0.07]")} />
            <span className={cn("text-[12px] leading-4", i === active ? "font-semibold text-fg" : "text-fg-3")}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReportHero({
  config,
  score,
  signal,
  minutesUsed,
  createdAt,
  personaName,
}: {
  config: ReportConfig;
  score: number | null;
  signal?: HiringSignal | null;
  minutesUsed: number | null;
  createdAt: number;
  personaName?: string;
}) {
  const persona = personaName ?? config.persona;
  return (
    <GlassCard radius="panel" padding="lg" glow className="report-card relative overflow-hidden">
      <GlowBackdrop position="top-left" size={520} intensity={0.6} className="no-print" />
      <div className="flex flex-col items-center gap-8 md:flex-row md:items-center md:gap-10">
        <ScoreRing score={score} />
        <div className="flex min-w-0 flex-1 flex-col gap-6 self-stretch">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{roleLabel(config.role)}</Badge>
              <Badge variant="neutral" className="capitalize">{config.level}</Badge>
              <Badge variant="neutral">{typeLabel(config.interview_type)}</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-fg-2">
              <span>
                Interviewer <span className="text-fg">{persona}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 text-fg-3" aria-hidden />
                {minutesUsed !== null ? (
                  <MonoNumber value={minutesUsed} format={{ maximumFractionDigits: 1 }} suffix=" min" className="text-fg" />
                ) : (
                  <span className="font-mono">{config.minutes} min</span>
                )}
              </span>
              <span>{fmtDate(createdAt)}</span>
            </div>
          </div>
          <SignalBand signal={signal} />
        </div>
      </div>
    </GlassCard>
  );
}
