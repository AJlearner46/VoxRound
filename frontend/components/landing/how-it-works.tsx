"use client";
import * as React from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { GlassCard } from "@/components/primitives/glass-card";
import { VoiceOrb, type OrbState } from "@/components/primitives/voice-orb";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/marketing/reveal";
import { Section, SectionHeader } from "@/components/marketing/section";
import { useStepLoop } from "@/components/marketing/use-loop";
import { cn, EASE } from "@/lib/utils";

/* ---------- Preview 1: role + interviewer selection ---------- */
const ROLES = ["Backend", "ML engineer", "Frontend", "Data scientist"];
const LEVELS = ["Junior", "Mid", "Senior"];

function ChooseRolePreview({ active }: { active: boolean }) {
  const step = useStepLoop(4, 1500, active, 1);
  const level = step === 3 ? 2 : 1;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {ROLES.map((r, i) => {
          const on = i === step;
          return (
            <span
              key={r}
              className={cn(
                "rounded-full border px-3 py-1 text-[12px] transition-[background-color,border-color,color] duration-200",
                on ? "border-ring/60 bg-accent/25 text-fg" : "border-border-strong text-fg-3",
              )}
            >
              {r}
            </span>
          );
        })}
      </div>
      <div className="grid grid-cols-3 rounded-control border border-border bg-black/20 p-0.5 text-center text-[12px]">
        {LEVELS.map((l, i) => (
          <span
            key={l}
            className={cn("rounded-[8px] py-1.5 transition-colors duration-200", i === level ? "bg-white/[0.08] text-fg" : "text-fg-3")}
          >
            {l}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-control border border-border bg-black/20 px-3 py-2.5">
        <span
          aria-hidden
          className="size-7 shrink-0 rounded-full"
          style={{ background: "radial-gradient(circle at 30% 25%, #C4B5FD, #6B4C8C 55%, #120F1C)" }}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-fg">Interviewer</p>
          <p className="truncate text-[12px] text-fg-3">Friendly, bar-raiser, strict</p>
        </div>
        <span className="font-mono text-[12px] tnum text-fg-2">20 min</span>
      </div>
    </div>
  );
}

/* ---------- Preview 2: orb + captions ---------- */
const BEATS: { state: OrbState; label: string; text: string; who: string }[] = [
  { state: "listening", label: "Listening", who: "You", text: "I would shard by tenant and put a cache in front of reads." },
  { state: "thinking", label: "Thinking", who: "Interviewer", text: "" },
  { state: "speaking", label: "Speaking", who: "Interviewer", text: "What happens when one tenant becomes much hotter than the rest?" },
];

function SpeakPreview({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const step = useStepLoop(3, 2600, active, 2);
  const beat = BEATS[step];
  return (
    <div className="flex flex-col items-center gap-4">
      <VoiceOrb state={beat.state} level={beat.state === "thinking" ? 0 : 0.5} size={84} />
      <div className="w-full">
        <div className="mb-2 flex items-center justify-between text-[12px]">
          <span className="text-fg-3">{beat.who}</span>
          <Badge variant="outline" dot>
            {beat.label}
          </Badge>
        </div>
        <div className="min-h-[3.75rem] rounded-control border border-border bg-black/20 px-3 py-2.5 text-[13px] leading-snug text-fg-2">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={step}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              {beat.text || "Reading your answer for what to probe next"}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ---------- Preview 3: scorecard fill ---------- */
const BARS = [
  { k: "Communication", v: 0.8 },
  { k: "Technical depth", v: 0.68 },
  { k: "Structure", v: 0.55 },
];

function ScorePreview({ active }: { active: boolean }) {
  const step = useStepLoop(2, 3200, active, 1);
  const filled = step === 1;
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden className="shrink-0 -rotate-90">
          <defs>
            <linearGradient id="hiw-ring" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#E4E4EA" />
              <stop offset="1" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <motion.circle
            cx="38"
            cy="38"
            r={r}
            fill="none"
            stroke="url(#hiw-ring)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={false}
            animate={{ strokeDashoffset: c * (1 - (filled ? 0.74 : 0.02)) }}
            transition={{ duration: 0.9, ease: EASE }}
          />
        </svg>
        <div>
          <p className="font-mono text-[28px] font-semibold leading-none tnum text-fg">{filled ? "74" : "--"}</p>
          <p className="mt-1.5 text-[12px] text-fg-3">Sample scorecard</p>
        </div>
      </div>
      <div className="space-y-2.5">
        {BARS.map((b, i) => (
          <div key={b.k}>
            <div className="mb-1 text-[12px] text-fg-3">{b.k}</div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <motion.div
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, #A1A1AA, #8B5CF6)", transformOrigin: "left" }}
                initial={false}
                animate={{ scaleX: filled ? b.v : 0.04 }}
                transition={{ duration: 0.8, ease: EASE, delay: filled ? i * 0.08 : 0 }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const STEPS = [
  { n: "01", title: "Choose role and interviewer", body: "Pick the role, level and interview type, then an interviewer persona. Add your resume and the job description if you want questions grounded in them.", Preview: ChooseRolePreview },
  { n: "02", title: "Speak naturally", body: "Talk the way you would in a real call. The interviewer waits for you to finish, then follows up on what you actually said.", Preview: SpeakPreview },
  { n: "03", title: "Get your scorecard", body: "Scoring runs after the call. You get a rubric breakdown, speaking analytics and a stronger version of each answer.", Preview: ScorePreview },
];

function StepCard({ s, index }: { s: (typeof STEPS)[number]; index: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const { Preview } = s;
  return (
    <Reveal index={index} className="h-full">
      <GlassCard ref={ref} padding="none" className="flex h-full flex-col overflow-hidden">
        <div className="border-b border-border bg-black/20 p-5" aria-hidden>
          <Preview active={inView} />
        </div>
        <div className="flex flex-1 flex-col p-6">
          <span className="font-mono text-[12px] tnum text-fg-3">{s.n}</span>
          <h3 className="mt-2 text-[18px] tracking-[-0.02em] text-fg">{s.title}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{s.body}</p>
        </div>
      </GlassCard>
    </Reveal>
  );
}

export function HowItWorks() {
  return (
    <Section id="how-it-works" labelledBy="hiw-title">
      <SectionHeader
        id="hiw-title"
        eyebrow="How it works"
        title="Three steps from setup to scorecard"
        description="No scheduling, no second person. Open the app, talk for twenty minutes, and know what to fix."
      />
      <ol className="grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.n}>
            <StepCard s={s} index={i} />
          </li>
        ))}
      </ol>
    </Section>
  );
}
