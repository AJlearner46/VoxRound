"use client";
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MonoNumber } from "@/components/primitives/mono-number";
import { EASE } from "@/lib/utils";

/** Overall score ring 0-100: silver to violet gradient stroke, mono number counting up. */
export function ScoreRing({ score, size = 168 }: { score: number | null; size?: number }) {
  const reduced = useReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score ?? 0)) / 100;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={score === null ? "Overall score unavailable" : `Overall score ${score} out of 100`}
    >
      <div
        aria-hidden
        className="no-print absolute inset-3 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(139,92,246,0.22) 0%, transparent 70%)" }}
      />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative -rotate-90">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#A1A1AA" />
            <stop offset="1" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(128,128,140,0.25)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id}g)`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduced ? c * (1 - pct) : c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {score === null ? (
          <span className="font-mono text-[40px] text-fg-3">--</span>
        ) : (
          <MonoNumber value={score} countUp className="text-[48px] font-medium leading-none tracking-[-0.05em] text-fg" />
        )}
        <span className="mt-1 font-mono text-[12px] text-fg-3">/ 100</span>
      </div>
    </div>
  );
}
