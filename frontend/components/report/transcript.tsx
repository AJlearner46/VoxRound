"use client";
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn, focusRing } from "@/lib/utils";
import { clock } from "@/lib/format";
import type { TranscriptTurn } from "@/lib/types";

/** Collapsible full transcript. */
export function TranscriptPanel({ turns, personaName }: { turns: TranscriptTurn[]; personaName?: string }) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  if (!turns.length) return null;
  const t0 = turns.find((t) => typeof t.ts === "number")?.ts;
  return (
    <Card className="report-card p-6">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn("flex w-full items-center justify-between gap-4 rounded-control text-left", focusRing)}
      >
        <span>
          <span className="block text-[16px] font-semibold tracking-[-0.02em]">Full transcript</span>
          <span className="block text-[13px] text-fg-2">
            <span className="font-mono tnum">{turns.length}</span> turns
          </span>
        </span>
        <ChevronDown className={cn("size-4 text-fg-3 transition-transform duration-200 ease-soft", open && "rotate-180")} aria-hidden />
      </button>
      <div id={id} hidden={!open} className="mt-5 flex max-h-[560px] flex-col gap-4 overflow-y-auto pr-1">
        {turns.map((t, i) => (
          <div key={i} className={cn("flex flex-col gap-1", t.role === "candidate" && "items-end")}>
            <span className="text-[12px] text-fg-3">
              {t.role === "candidate" ? "You" : (personaName ?? "Interviewer")}
              {typeof t.ts === "number" && t0 !== undefined && <span className="ml-2 font-mono tnum">{clock(t.ts - t0)}</span>}
            </span>
            <p
              className={cn(
                "max-w-[85%] whitespace-pre-wrap rounded-control border px-3 py-2 text-[14px] leading-relaxed",
                t.role === "candidate" ? "border-ring/25 bg-accent/[0.12] text-fg" : "border-border bg-white/[0.02] text-fg-2",
              )}
            >
              {t.text}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
