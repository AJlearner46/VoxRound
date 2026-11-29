"use client";
import * as React from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Cycles 0..steps-1 every `ms` while `enabled`. Under prefers-reduced-motion it never ticks
 * and returns `staticStep` so previews render a meaningful still frame.
 */
export function useStepLoop(steps: number, ms: number, enabled: boolean, staticStep = steps - 1) {
  const reduced = useReducedMotion();
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (!enabled || reduced) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % steps), ms);
    return () => window.clearInterval(id);
  }, [enabled, reduced, steps, ms]);
  return reduced ? staticStep : i;
}
