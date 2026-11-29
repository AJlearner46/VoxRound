"use client";
import * as React from "react";
import { animate, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface MonoNumberProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  value: number | string;
  prefix?: string;
  suffix?: string;
  suffixClassName?: string;
  /** Intl.NumberFormat options, e.g. { maximumFractionDigits: 1 }. Numbers only. */
  format?: Intl.NumberFormatOptions;
  /** Count up from 0 on mount / animate between values. Skipped under prefers-reduced-motion. */
  countUp?: boolean;
}

/** Geist Mono + tabular figures: for every number that matters (timer, credits, ms, score). */
export function MonoNumber({ value, prefix, suffix, suffixClassName, format, countUp = false, className, ...props }: MonoNumberProps) {
  const reduced = useReducedMotion();
  const fmt = React.useMemo(() => new Intl.NumberFormat("en-US", format), [format]);
  const ref = React.useRef<HTMLSpanElement>(null);
  const prev = React.useRef(0);
  const isNum = typeof value === "number";

  React.useEffect(() => {
    if (!isNum || !countUp || reduced || !ref.current) return;
    const el = ref.current;
    const controls = animate(prev.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = fmt.format(v);
      },
      onComplete: () => {
        prev.current = value;
      },
    });
    return () => {
      controls.stop();
      prev.current = value;
    };
  }, [value, isNum, countUp, reduced, fmt]);

  const text = isNum ? fmt.format(value) : value;
  return (
    <span className={cn("font-mono tnum tracking-tight", className)} {...props}>
      {prefix}
      <span ref={ref}>{text}</span>
      {suffix && <span className={suffixClassName}>{suffix}</span>}
    </span>
  );
}
