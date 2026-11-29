"use client";
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { MonoNumber } from "@/components/primitives/mono-number";
import { EASE } from "@/lib/utils";
import type { Report } from "@/lib/types";
import { DIMENSIONS, dimensionLabel } from "@/lib/report-utils";

/** Horizontal bars with the one-line evidence under each. */
export function RubricBars({ rubric, weakest }: { rubric: NonNullable<Report["rubric"]>; weakest?: string | null }) {
  const reduced = useReducedMotion();
  const rows = DIMENSIONS.filter((d) => rubric[d]);
  if (!rows.length) return null;
  return (
    <Card className="report-card flex flex-col gap-5 p-6">
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Rubric breakdown</h2>
        <p className="text-[13px] text-fg-2">Scored 1 to 5 against what interviewers look for.</p>
      </div>
      <ul className="flex flex-col gap-5">
        {rows.map((d, i) => {
          const item = rubric[d]!;
          const pct = Math.max(0, Math.min(5, item.score)) / 5;
          return (
            <li key={d} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-medium text-fg">
                  {dimensionLabel(d)}
                  {weakest === d && <span className="ml-2 text-[12px] font-normal text-fg-3">weakest</span>}
                </span>
                <span className="font-mono tnum text-[14px] text-fg">
                  <MonoNumber value={item.score} countUp format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} />
                  <span className="text-fg-3">/5</span>
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
                role="meter"
                aria-label={dimensionLabel(d)}
                aria-valuemin={0}
                aria-valuemax={5}
                aria-valuenow={item.score}
              >
                <motion.div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#8E8E96,#8B5CF6)]"
                  initial={{ width: reduced ? `${pct * 100}%` : 0 }}
                  animate={{ width: `${pct * 100}%` }}
                  transition={{ duration: 0.7, ease: EASE, delay: reduced ? 0 : i * 0.04 }}
                />
              </div>
              {item.evidence && <p className="text-[13px] leading-relaxed text-fg-2">{item.evidence}</p>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
