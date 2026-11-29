"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { GlassCard } from "@/components/primitives/glass-card";
import { EASE } from "@/lib/utils";

const LINES: React.ReactNode[] = [
  <>Every follow-up question is generated from <em className="not-italic text-fg">your</em> answer.</>,
  <>Rules decide where the interview goes. The model only phrases the question.</>,
  <>Pauses are fine. The interviewer waits while you think.</>,
  <>Your scorecard is written after the call, never during it.</>,
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 rounded-md text-[15px] font-semibold tracking-[-0.03em] text-fg focus-visible:outline-2 focus-visible:outline-ring ${className}`}>
      <span aria-hidden className="size-3 rounded-full bg-[radial-gradient(circle_at_30%_30%,#C4B5FD,#6B4C8C_70%)] shadow-[0_0_14px_var(--accent-glow)]" />
      VoxRound
    </Link>
  );
}

/** Split layout: left 55% breathing orb + rotating line; right glass form card. */
export function AuthLayout({
  title, subtitle, children, footer,
}: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setI((n) => (n + 1) % LINES.length), 5200);
    return () => clearInterval(t);
  }, [reduced]);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[55fr_45fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-elevated p-10 lg:flex">
        <Logo />
        <div className="relative grid place-items-center">
          <GlowBackdrop size={760} className="left-1/2 top-1/2" />
          <VoiceOrb state="idle" size={300} label="VoxRound voice interviewer" />
        </div>
        <div className="min-h-[88px] max-w-md">
          <AnimatePresence mode="wait">
            <motion.p
              key={i}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="text-[22px] font-medium leading-snug tracking-[-0.025em] text-fg-2"
            >
              {LINES[i]}
            </motion.p>
          </AnimatePresence>
        </div>
      </aside>

      <main className="relative flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 lg:hidden"><Logo /></div>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="w-full max-w-[420px]"
        >
          <GlassCard padding="lg" radius="panel" className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-fg">{title}</h1>
              {subtitle && <p className="text-[14px] leading-relaxed text-fg-2">{subtitle}</p>}
            </div>
            {children}
          </GlassCard>
          {footer && <div className="mt-6 text-center text-[13px] text-fg-3">{footer}</div>}
        </motion.div>
      </main>
    </div>
  );
}
