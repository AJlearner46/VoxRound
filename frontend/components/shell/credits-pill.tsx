"use client";
import * as React from "react";
import Link from "next/link";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MonoNumber } from "@/components/primitives/mono-number";
import { useCredits } from "@/lib/credits";
import { FREE_CREDITS, LOW_CREDITS } from "@/lib/config";
import { CREDIT_RULE } from "@/lib/packs";
import { cn, focusRing } from "@/lib/utils";

function Ring({ ratio, low }: { ratio: number; low: boolean }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 20 20" className="size-5 -rotate-90" aria-hidden>
      <circle cx="10" cy="10" r={r} fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
      <circle
        cx="10" cy="10" r={r} fill="none" strokeWidth="2" strokeLinecap="round"
        stroke={low ? "var(--warning)" : "var(--silver-to)"}
        strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0.04, ratio)))}
        style={{ transition: "stroke-dashoffset 400ms cubic-bezier(0.22,1,0.36,1)" }}
      />
    </svg>
  );
}

/** `◆ 42 credits` with a thin ring; amber glow under 10 credits; click for the buy popover. */
export function CreditsPill() {
  const { balance, isLow } = useCredits();
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${balance} credits${isLow ? ", running low" : ""}. Open credits menu`}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-full border bg-surface/80 pl-2 pr-3.5 font-mono text-[13px] tnum transition-[border-color,box-shadow,background-color] duration-200 ease-soft hover:bg-surface-2",
          isLow
            ? "border-warning/40 text-warning shadow-[0_0_24px_-6px_rgba(251,191,36,0.45)]"
            : "border-border-strong text-fg",
          focusRing,
        )}
      >
        <Ring ratio={balance / FREE_CREDITS} low={isLow} />
        <span><span aria-hidden>◆ </span>{balance} <span className="hidden text-fg-3 sm:inline">credits</span></span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] text-fg-2">Balance</span>
            <span className="text-[12px] text-fg-3">≈ <MonoNumber value={balance} /> interview minutes</span>
          </div>
          <MonoNumber value={balance} prefix="◆ " className="text-[40px] font-medium leading-none tracking-[-0.04em] text-fg" />
          <Progress value={Math.min(100, (balance / FREE_CREDITS) * 100)} aria-label="Credit balance" />
          {isLow && (
            <p className="rounded-control border border-warning/25 bg-warning/10 px-3 py-2 text-[13px] text-warning">
              Running low: under {LOW_CREDITS} credits. Top up to keep practicing.
            </p>
          )}
          <p className="text-[12px] leading-relaxed text-fg-3">{CREDIT_RULE}</p>
        </div>
        <div className="flex gap-2 border-t border-border p-3">
          <Button asChild className="flex-1"><Link href="/app/credits">Buy credits</Link></Button>
          <Button asChild variant="ghost"><Link href="/app/credits">Usage</Link></Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
