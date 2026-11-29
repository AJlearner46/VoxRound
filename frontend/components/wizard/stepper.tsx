"use client";
import { Check } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";
import { STEPS } from "@/lib/wizard-state";

export function Stepper({ step, maxStep, onGo }: { step: number; maxStep: number; onGo: (n: number) => void }) {
  return (
    <nav aria-label="Interview setup progress">
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => {
          const current = s.id === step;
          const done = s.id < step || (s.id <= maxStep && !current);
          const reachable = s.id <= maxStep && !current;
          return (
            <li key={s.id} className={cn("flex items-center gap-2", i < STEPS.length - 1 && "flex-1")}>
              <button
                type="button"
                onClick={() => reachable && onGo(s.id)}
                disabled={!reachable && !current}
                aria-current={current ? "step" : undefined}
                aria-label={`Step ${s.id} of ${STEPS.length}: ${s.label}${done ? ", completed" : ""}`}
                className={cn(
                  "group flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-2 text-[13px] font-medium transition-colors",
                  focusRing,
                  current ? "text-fg" : reachable ? "text-fg-2 hover:text-fg" : "text-fg-3",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full border font-mono text-[12px] tnum transition-colors duration-200",
                    current
                      ? "border-ring/70 bg-accent/25 text-fg shadow-[0_0_16px_-4px_var(--accent-glow)]"
                      : done
                        ? "border-border-strong bg-surface-3 text-fg"
                        : "border-border-strong bg-transparent text-fg-3",
                  )}
                >
                  {done && !current ? <Check className="size-3.5" aria-hidden /> : s.id}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <span aria-hidden className="h-px flex-1 bg-border-strong">
                  <span
                    className={cn("block h-full bg-fg-3 transition-[width] duration-300 ease-soft", s.id < step ? "w-full" : "w-0")}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
