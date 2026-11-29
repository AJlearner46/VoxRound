"use client";
import * as React from "react";
import { Card } from "@/components/ui/card";
import { MonoNumber } from "@/components/primitives/mono-number";
import { Sparkline } from "@/components/primitives/sparkline";
import type { Analytics } from "@/lib/types";
import { talkPercent } from "@/lib/report-utils";

const MIN = 60;
const MAX = 220;
const IDEAL: [number, number] = [120, 160];
const pos = (w: number) => `${((Math.max(MIN, Math.min(MAX, w)) - MIN) / (MAX - MIN)) * 100}%`;

function WpmGauge({ wpm, assessment, byTurn }: { wpm: number; assessment?: string | null; byTurn?: number[] }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <MonoNumber value={Math.round(wpm)} countUp className="text-[40px] font-medium leading-none tracking-[-0.04em] text-fg" />
          <span className="font-mono text-[12px] text-fg-3">wpm</span>
        </div>
        {assessment && <span className="text-[13px] capitalize text-fg-2">{assessment}</span>}
      </div>
      <div className="flex flex-col gap-1.5">
        <div
          className="relative h-2 rounded-full bg-white/[0.07]"
          role="img"
          aria-label={`Speaking pace ${Math.round(wpm)} words per minute. Ideal range ${IDEAL[0]} to ${IDEAL[1]}.`}
        >
          <div
            className="absolute inset-y-0 rounded-full bg-[rgba(139,92,246,0.28)] ring-1 ring-inset ring-[rgba(139,92,246,0.35)]"
            style={{ left: pos(IDEAL[0]), width: `calc(${pos(IDEAL[1])} - ${pos(IDEAL[0])})` }}
          />
          <div
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-fg shadow-[0_0_0_3px_rgba(139,92,246,0.35)]"
            style={{ left: pos(wpm) }}
          />
        </div>
        <div className="relative h-4 font-mono text-[11px] text-fg-3">
          <span className="absolute left-0">{MIN}</span>
          <span className="absolute -translate-x-1/2" style={{ left: pos(IDEAL[0]) }}>{IDEAL[0]}</span>
          <span className="absolute -translate-x-1/2" style={{ left: pos(IDEAL[1]) }}>{IDEAL[1]}</span>
          <span className="absolute right-0">{MAX}</span>
        </div>
        <p className="text-[12px] text-fg-3">Shaded: ideal {IDEAL[0]} to {IDEAL[1]} wpm.</p>
      </div>
      {byTurn && byTurn.length >= 2 && (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="text-[12px] text-fg-3">Pace by answer</span>
          <Sparkline data={byTurn} width={120} height={28} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, suffix, format, hint }: { label: string; value: number; suffix?: string; format?: Intl.NumberFormatOptions; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-control border border-border bg-white/[0.02] p-3">
      <span className="text-[12px] text-fg-3">{label}</span>
      <MonoNumber
        value={value}
        countUp
        format={format}
        suffix={suffix}
        suffixClassName="ml-0.5 text-[12px] text-fg-3"
        className="text-[22px] font-medium leading-none tracking-[-0.03em] text-fg"
      />
      {hint && <span className="text-[12px] text-fg-3">{hint}</span>}
    </div>
  );
}

export function SpeakingAnalytics({ analytics }: { analytics: Analytics }) {
  const a = analytics;
  const talk = talkPercent(a.talk_ratio);
  const fillers = Object.entries(a.fillers ?? {}).sort((x, y) => y[1] - x[1]).slice(0, 5);
  const hasAny = typeof a.wpm === "number" || a.filler_total !== undefined || a.longest_pause_secs !== undefined || talk;
  if (!hasAny) return null;
  return (
    <Card className="report-card flex flex-col gap-6 p-6">
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Speaking analytics</h2>
        <p className="text-[13px] text-fg-2">Measured from your audio, not guessed.</p>
      </div>
      {typeof a.wpm === "number" && <WpmGauge wpm={a.wpm} assessment={a.wpm_assessment} byTurn={a.wpm_by_turn} />}
      <div className="grid grid-cols-2 gap-3">
        {a.filler_total !== undefined && (
          <Stat
            label="Filler words"
            value={a.filler_total}
            hint={a.filler_per_100_words !== undefined ? `${a.filler_per_100_words.toFixed(1)} per 100 words` : undefined}
          />
        )}
        {a.longest_pause_secs !== undefined && (
          <Stat label="Longest pause" value={a.longest_pause_secs} format={{ maximumFractionDigits: 1 }} suffix="s" />
        )}
        {a.thinking_pause_secs !== undefined && (
          <Stat label="Thinking pauses" value={a.thinking_pause_secs} format={{ maximumFractionDigits: 0 }} suffix="s" hint="total" />
        )}
        {a.avg_words_per_answer !== undefined && <Stat label="Words per answer" value={Math.round(a.avg_words_per_answer)} />}
      </div>
      {fillers.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[12px] text-fg-3">Top fillers</span>
          <ul className="flex flex-wrap gap-1.5">
            {fillers.map(([word, n]) => (
              <li
                key={word}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-white/[0.03] px-2.5 py-0.5 text-[12px] text-fg-2"
              >
                {word}
                <span className="font-mono tnum text-fg">{n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {talk && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-fg-3">Talk time</span>
            <span className="font-mono tnum text-fg-2">
              You {talk.you}% <span className="text-fg-3">/</span> Interviewer {talk.interviewer}%
            </span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.07]" role="img" aria-label={`You spoke ${talk.you} percent of the time`}>
            <div className="h-full bg-[linear-gradient(90deg,#8E8E96,#8B5CF6)]" style={{ width: `${talk.you}%` }} />
          </div>
        </div>
      )}
    </Card>
  );
}
