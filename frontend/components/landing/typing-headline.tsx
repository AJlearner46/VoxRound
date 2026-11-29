"use client";
import * as React from "react";
import { useReducedMotion } from "framer-motion";

const WORDS = ["system design", "ML engineer", "behavioral", "frontend"] as const;

type Phase = { word: number; chars: number; dir: "type" | "hold" | "erase" };

/**
 * "Rehearse your next ___ interview". The cycling word sits in a grid cell stacked with every
 * candidate word (invisible), so the line is always as wide as the longest word: zero layout shift.
 * Reduced motion: static first word, no caret, no timers.
 */
export function TypingHeadline() {
  const reduced = useReducedMotion();
  const [p, setP] = React.useState<Phase>({ word: 0, chars: WORDS[0].length, dir: "hold" });

  React.useEffect(() => {
    if (reduced) return;
    const w = WORDS[p.word];
    let delay: number;
    let next: Phase;
    if (p.dir === "hold") {
      delay = 1800;
      next = { ...p, dir: "erase" };
    } else if (p.dir === "erase") {
      delay = 28;
      next = p.chars <= 0 ? { word: (p.word + 1) % WORDS.length, chars: 0, dir: "type" } : { ...p, chars: p.chars - 1 };
    } else {
      delay = 55;
      next = p.chars >= w.length ? { ...p, chars: w.length, dir: "hold" } : { ...p, chars: p.chars + 1 };
    }
    const id = window.setTimeout(() => setP(next), delay);
    return () => window.clearTimeout(id);
  }, [p, reduced]);

  const shown = reduced ? WORDS[0] : WORDS[p.word].slice(0, p.chars);

  return (
    <h1 className="text-[clamp(2.5rem,6vw,4rem)] font-semibold leading-[1.04] tracking-[-0.03em]">
      <span className="sr-only">Rehearse your next system design, ML engineer, behavioral or frontend interview</span>
      <span aria-hidden className="block">
        <span className="text-silver block pb-[0.08em]">Rehearse your next</span>
        <span className="grid">
          {WORDS.map((w) => (
            <span key={w} className="invisible col-start-1 row-start-1 whitespace-nowrap pb-[0.08em]">
              {w}
            </span>
          ))}
          <span className="col-start-1 row-start-1 whitespace-nowrap pb-[0.08em] text-[#C9B6E8]">
            {shown}
            {!reduced && <span className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.1em] animate-pulse rounded-full bg-ring" />}
          </span>
        </span>
        <span className="text-silver block pb-[0.08em]">interview</span>
      </span>
    </h1>
  );
}
