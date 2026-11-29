"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ChevronUp } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";
import { GlassCard } from "@/components/primitives/glass-card";
import { MonoNumber } from "@/components/primitives/mono-number";
import { TYPE_LABEL, type Options } from "@/lib/types";
import type { WizardState } from "@/lib/wizard-state";
import { roleLabel } from "./role-step";

function Rows({ state, options }: { state: WizardState; options: Options }) {
  const persona = options.personas.find((p) => p.id === state.persona);
  const rows: [string, string][] = [
    ["Role", state.role ? roleLabel(state.role) : "Not chosen"],
    ["Level", state.level ? state.level[0].toUpperCase() + state.level.slice(1) : "Not chosen"],
    ["Type", state.type ? TYPE_LABEL[state.type] : "Not chosen"],
    ["Interviewer", persona ? persona.name : "Not chosen"],
  ];
  const skills = (state.resume?.skills.length ?? 0) + (state.jd?.skills.length ?? 0);
  if (skills) rows.push(["Skills", String(skills)]);
  if (state.focus.length) rows.push(["Focus", state.focus.join(", ")]);
  return (
    <dl className="flex flex-col gap-2.5">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 text-[13px]">
          <dt className="shrink-0 text-fg-3">{k}</dt>
          <dd className={cn("min-w-0 truncate text-right", v === "Not chosen" ? "text-fg-3" : "text-fg")}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Cost({ minutes, balance, isLow }: { minutes: number; balance: number; isLow: boolean }) {
  const insufficient = balance < minutes;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-fg-2">Estimated cost</span>
        <MonoNumber value={minutes} suffix=" credits" suffixClassName="text-[13px] font-normal text-fg-2" className="text-[20px] font-medium text-fg" />
      </div>
      <div className="flex items-baseline justify-between gap-3 text-[13px] text-fg-3">
        <span>Balance</span>
        <MonoNumber value={balance} className={cn(insufficient ? "text-danger" : isLow ? "text-warning" : "text-fg-2")} />
      </div>
      {insufficient ? (
        <p role="alert" className="flex items-start gap-2 rounded-control border border-danger/25 bg-danger/10 p-2.5 text-[12px] leading-snug text-danger">
          <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Not enough credits for this length.{" "}
            <Link href="/app/credits" className="font-medium underline underline-offset-4">
              Get credits
            </Link>
          </span>
        </p>
      ) : isLow ? (
        <p className="flex items-start gap-2 rounded-control border border-warning/25 bg-warning/10 p-2.5 text-[12px] leading-snug text-warning">
          <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Low balance.{" "}
            <Link href="/app/credits" className="font-medium underline underline-offset-4">
              Top up
            </Link>
          </span>
        </p>
      ) : (
        <p className="text-[12px] text-fg-3">Charged when the call ends, only for minutes used.</p>
      )}
    </div>
  );
}

export function SummaryCard({ state, options, balance, isLow }: { state: WizardState; options: Options; balance: number; isLow: boolean }) {
  const [open, setOpen] = React.useState(false);
  const bodyId = React.useId();
  const insufficient = balance < state.minutes;

  return (
    <>
      {/* md+: sticky card */}
      <aside aria-label="Interview summary" className="hidden md:sticky md:top-24 md:block md:self-start">
        <GlassCard padding="md" className="flex flex-col gap-5">
          <h2 className="text-[14px] font-medium text-fg">Summary</h2>
          <Rows state={state} options={options} />
          <div className="h-px bg-border" />
          <Cost minutes={state.minutes} balance={balance} isLow={isLow} />
        </GlassCard>
      </aside>

      {/* mobile: collapsed bottom bar */}
      <aside aria-label="Interview summary" className="fixed inset-x-0 bottom-0 z-30 md:hidden">
        <div className="glass rounded-t-card border-x-0 border-b-0 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((v) => !v)}
            className={cn("flex w-full items-center justify-between gap-3 rounded-control", focusRing)}
          >
            <span className="flex items-baseline gap-2 text-[13px] text-fg-2">
              Summary
              <MonoNumber value={state.minutes} suffix=" credits" suffixClassName="font-sans text-[12px] text-fg-3" className={cn("text-[15px] font-medium", insufficient ? "text-danger" : "text-fg")} />
            </span>
            <ChevronUp aria-hidden className={cn("size-4 text-fg-3 transition-transform duration-200", open && "rotate-180")} />
          </button>
          <div id={bodyId} inert={!open} className={cn("grid transition-[grid-template-rows] duration-300 ease-soft", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
            <div className="min-h-0 overflow-hidden">
              <div className="flex flex-col gap-4 pb-1 pt-4">
                <Rows state={state} options={options} />
                <div className="h-px bg-border" />
                <Cost minutes={state.minutes} balance={balance} isLow={isLow} />
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
