"use client";
import * as React from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, Headphones, Mic, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MonoNumber } from "@/components/primitives/mono-number";
import { MIC_ERROR_COPY } from "@/lib/audio";
import { TYPE_LABEL, type Options } from "@/lib/types";
import type { WizardState } from "@/lib/wizard-state";
import { MicMeter } from "./mic-meter";
import { roleLabel } from "./role-step";
import { useMicCheck } from "./use-mic-check";

export type SubmitIssue = { message: string; credits: boolean } | null;

export function ReviewStep({
  options,
  state,
  balance,
  isLow,
  submitting,
  issue,
  onEdit,
  onSubmit,
}: {
  options: Options;
  state: WizardState;
  balance: number;
  isLow: boolean;
  submitting: boolean;
  issue: SubmitIssue;
  onEdit: (step: number) => void;
  onSubmit: () => void;
}) {
  const mic = useMicCheck();
  const persona = options.personas.find((p) => p.id === state.persona);
  const insufficient = balance < state.minutes;
  const micBlocked = mic.status === "error" && mic.error === "denied";
  const skills = (state.resume?.skills.length ?? 0) + (state.jd?.skills.length ?? 0);

  const rows: { label: string; value: string; step: number }[] = [
    { label: "Role", value: `${roleLabel(state.role)} · ${state.level ? state.level[0].toUpperCase() + state.level.slice(1) : ""}`, step: 1 },
    { label: "Type", value: `${state.type ? TYPE_LABEL[state.type] : ""} · ${state.minutes} min`, step: 1 },
    {
      label: "Context",
      value:
        [state.resume || state.resumeFile || state.resumeText ? "Resume" : "", state.jdText || state.jd?.skills.length ? "Job description" : ""]
          .filter(Boolean)
          .join(" + ") || "None added",
      step: 2,
    },
    { label: "Focus", value: state.focus.join(", ") || "General", step: 2 },
    { label: "Interviewer", value: persona ? `${persona.name}, ${persona.label}` : "", step: 3 },
  ];

  return (
    <div className="flex flex-col gap-8">
      <dl className="divide-y divide-border rounded-card border border-border bg-surface/50">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="w-24 shrink-0 text-[13px] text-fg-3">{r.label}</dt>
            <dd className="min-w-0 flex-1 truncate text-[14px] text-fg">{r.value}</dd>
            <Button type="button" variant="subtle" size="icon-sm" aria-label={`Edit ${r.label.toLowerCase()}`} onClick={() => onEdit(r.step)}>
              <Pencil aria-hidden />
            </Button>
          </div>
        ))}
        {skills > 0 && (
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="w-24 shrink-0 text-[13px] text-fg-3">Skills</dt>
            <dd className="flex-1 text-[14px] text-fg">
              <MonoNumber value={skills} /> tracked
            </dd>
          </div>
        )}
      </dl>

      <section aria-label="Microphone check" className="flex flex-col gap-4 rounded-card border border-border-strong bg-surface-2/40 p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-[14px] font-medium text-fg">
            <Mic aria-hidden className="size-4 text-fg-2" /> Microphone check
          </h3>
          {mic.heard && (
            <Badge variant="success">
              <CheckCircle2 aria-hidden /> Sounds good
            </Badge>
          )}
        </div>

        {mic.status === "error" && mic.error ? (
          <div role="alert" className="flex flex-col items-start gap-3 rounded-control border border-danger/25 bg-danger/10 p-4">
            <p className="flex items-start gap-2 text-[14px] font-medium text-danger">
              <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              {MIC_ERROR_COPY[mic.error].title}
            </p>
            <p className="text-[13px] leading-relaxed text-fg-2">{MIC_ERROR_COPY[mic.error].body}</p>
            <Button type="button" variant="ghost" size="sm" onClick={() => void mic.start()}>
              Try again
            </Button>
          </div>
        ) : mic.status === "idle" || mic.status === "requesting" ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-[13px] leading-relaxed text-fg-2">
              Your browser will ask for microphone access. Audio stays on this device until you enter the room.
            </p>
            <Button type="button" variant="ghost" size="sm" loading={mic.status === "requesting"} onClick={() => void mic.start()}>
              Enable microphone
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <MicMeter levelRef={mic.levelRef} active />
            <p className="text-[13px] text-fg-2" role="status" aria-live="polite">
              {mic.heard ? "We can hear you clearly." : "Say \"hello\" to test your microphone."}
            </p>
          </div>
        )}

        <p className="flex items-start gap-2 text-[13px] leading-relaxed text-fg-3">
          <Headphones aria-hidden className="mt-0.5 size-4 shrink-0" />
          Headphones are recommended. They stop the interviewer's voice from feeding back into your microphone.
        </p>
      </section>

      <section aria-label="Cost" className="flex flex-col gap-3 rounded-card border border-border bg-surface/50 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[14px] text-fg-2">This interview uses</span>
          <MonoNumber value={state.minutes} suffix=" credits" suffixClassName="text-[14px] font-normal text-fg-2" className="text-[20px] font-medium text-fg" />
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[13px] text-fg-3">
          <span>Your balance</span>
          <MonoNumber value={balance} suffix=" credits" />
        </div>
        <p className="text-[12px] leading-relaxed text-fg-3">{options.credit_rule}</p>
        {insufficient ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-control border border-danger/25 bg-danger/10 p-3 text-[13px] text-danger">
            <p className="flex items-start gap-2">
              <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              You need {state.minutes} credits but have {balance}.
            </p>
            <Link href="/app/credits" className="font-medium underline underline-offset-4">
              Get more credits
            </Link>
          </div>
        ) : isLow ? (
          <p className="flex items-start gap-2 rounded-control border border-warning/25 bg-warning/10 p-3 text-[13px] text-warning">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Your balance is low. After this interview you will have {Math.max(0, balance - state.minutes)} left.{" "}
              <Link href="/app/credits" className="font-medium underline underline-offset-4">
                Top up
              </Link>
            </span>
          </p>
        ) : null}
      </section>

      <div className="flex flex-col gap-3" aria-live="polite">
        {issue && (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-control border border-danger/25 bg-danger/10 p-4 text-[14px] text-danger">
            <p className="flex items-start gap-2">
              <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              {issue.message}
            </p>
            {issue.credits && (
              <Link href="/app/credits" className="text-[13px] font-medium underline underline-offset-4">
                Go to credits
              </Link>
            )}
          </div>
        )}
        <Button
          type="button"
          size="lg"
          loading={submitting}
          disabled={insufficient || micBlocked}
          onClick={onSubmit}
          className="w-full shadow-[0_0_40px_-8px_var(--accent-glow)] sm:w-auto sm:self-start"
        >
          Enter interview room
        </Button>
        {micBlocked && <p className="text-[13px] text-fg-3">Allow microphone access to continue.</p>}
      </div>
    </div>
  );
}
