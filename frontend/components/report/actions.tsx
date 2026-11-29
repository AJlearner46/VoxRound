"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/** Top 3 actions with the prominent "Practice this weakness" CTA. */
export function TopActions({ actions, practiceHref, weakestLabel }: { actions: string[]; practiceHref?: string; weakestLabel?: string | null }) {
  if (!actions.length && !practiceHref) return null;
  return (
    <Card className="report-card flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Do these next time</h2>
          <p className="text-[13px] text-fg-2">The three changes most likely to move your score.</p>
        </div>
        {practiceHref && (
          <Button asChild size="lg" className="no-print shrink-0">
            <Link href={practiceHref}>
              Practice this weakness
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </div>
      {actions.length > 0 && (
        <ol className="flex flex-col gap-3">
          {actions.map((a, i) => (
            <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-fg">
              <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong font-mono text-[12px] text-fg-2">
                {i + 1}
              </span>
              <span>{a}</span>
            </li>
          ))}
        </ol>
      )}
      {weakestLabel && practiceHref && (
        <p className="no-print text-[12px] text-fg-3">Starts a 15-minute drill focused on {weakestLabel.toLowerCase()}.</p>
      )}
    </Card>
  );
}

export function StrengthsList({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <Card className="report-card flex flex-col gap-4 p-6">
      <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Strengths</h2>
      <ul className="flex flex-col gap-2.5">
        {items.map((s, i) => (
          <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-fg-2">
            <Check className="mt-1 size-4 shrink-0 text-[#A78BFA]" aria-hidden />
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
