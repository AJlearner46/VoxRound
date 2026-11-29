"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn, EASE } from "@/lib/utils";
import type { Line } from "./use-interview-call";

/** Last two lines only; the older one fades. A live (non-final) user line is shown as the newest. */
export function Captions({ lines, interim, botName, visible }: { lines: Line[]; interim: string; botName: string; visible: boolean }) {
  const reduced = useReducedMotion();
  const shown: { key: string; who: Line["who"]; text: string }[] = lines.slice(interim ? -1 : -2).map((l) => ({ key: String(l.id), who: l.who, text: l.text }));
  if (interim) shown.push({ key: "interim", who: "me", text: interim });

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      aria-label="Live captions"
      className={cn("flex min-h-[92px] w-full max-w-2xl flex-col items-center justify-end gap-2 px-4 text-center", !visible && "invisible")}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {visible &&
          shown.map((l, i) => {
            const newest = i === shown.length - 1;
            return (
              <motion.p
                key={l.key}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: newest ? 1 : 0.4, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: EASE }}
                className={cn("text-balance text-[16px] leading-snug sm:text-[18px]", l.who === "me" ? "text-fg-2" : "text-fg", l.key === "interim" && "italic")}
              >
                <span className="mr-2 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-3">{l.who === "me" ? "You" : botName}</span>
                {l.text}
              </motion.p>
            );
          })}
      </AnimatePresence>
    </div>
  );
}
