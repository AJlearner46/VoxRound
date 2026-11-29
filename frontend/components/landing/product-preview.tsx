"use client";
import * as React from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Captions, FileText, Mic, PhoneOff } from "lucide-react";
import { VoiceOrb, type OrbState } from "@/components/primitives/voice-orb";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/marketing/reveal";
import { Section, SectionHeader } from "@/components/marketing/section";
import { useStepLoop } from "@/components/marketing/use-loop";
import { cn, EASE, focusRing } from "@/lib/utils";

const STAGES = ["Intro", "Resume", "Technical", "Behavioral", "Wrap-up"];
const ROOM_BEATS: { state: OrbState; label: string; caption: string }[] = [
  { state: "listening", label: "Listening", caption: "...so I would partition the queue by tenant and cap retries per partition." },
  { state: "thinking", label: "Thinking", caption: "Take your time, still listening." },
  { state: "speaking", label: "Interviewer is speaking", caption: "And what is your plan when a partition falls behind?" },
];

function Room({ active }: { active: boolean }) {
  const step = useStepLoop(3, 2800, active, 2);
  const beat = ROOM_BEATS[step];
  const reduced = useReducedMotion();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
        <ol className="hidden items-center gap-1 sm:flex">
          {STAGES.map((s, i) => (
            <li key={s} className="flex items-center gap-1">
              <span className={cn("rounded-full px-2.5 py-1 text-[11px]", i === 2 ? "bg-white/[0.08] text-fg" : "text-fg-3")}>{s}</span>
              {i < STAGES.length - 1 && <span className="h-px w-3 bg-border-strong" />}
            </li>
          ))}
        </ol>
        <span className="text-[12px] text-fg-2 sm:hidden">Technical</span>
        <div className="flex items-center gap-3 text-[12px]">
          <span className="font-mono tnum text-fg">12:40</span>
          <Badge variant="success" dot mono>
            connected
          </Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-8">
        <VoiceOrb state={beat.state} level={beat.state === "thinking" ? 0 : 0.55} size={170} />
        <p className="text-[13px] text-fg-2">{beat.label}</p>
        <div className="h-12 max-w-md text-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={step}
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="text-[15px] leading-snug text-fg"
            >
              {beat.caption}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
      <div className="flex justify-center pb-5">
        <div className="glass flex items-center gap-1.5 rounded-full p-1.5" aria-hidden>
          {[Mic, Captions, FileText].map((Icon, i) => (
            <span key={i} className="grid size-9 place-items-center rounded-full text-fg-2">
              <Icon className="size-4" />
            </span>
          ))}
          <span className="grid size-9 place-items-center rounded-full bg-danger/15 text-danger">
            <PhoneOff className="size-4" />
          </span>
        </div>
      </div>
    </div>
  );
}

const RUBRIC = [
  ["Technical depth", 0.7],
  ["Problem solving", 0.74],
  ["Communication", 0.82],
  ["Structure", 0.58],
  ["Role fit", 0.66],
] as const;

function Report({ active: inView }: { active: boolean }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    const id = window.setTimeout(() => setMounted(true), 80);
    return () => window.clearTimeout(id);
  }, []);
  const active = inView && mounted;
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="grid h-full gap-6 p-5 sm:p-8 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
      <div className="flex items-center gap-5 md:flex-col md:gap-4">
        <div className="relative">
          <svg width="124" height="124" viewBox="0 0 124 124" className="-rotate-90" aria-hidden>
            <defs>
              <linearGradient id="pp-ring" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#EDEDEF" />
                <stop offset="1" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
            <circle cx="62" cy="62" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
            <motion.circle
              cx="62"
              cy="62"
              r={r}
              fill="none"
              stroke="url(#pp-ring)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={c}
              initial={false}
              animate={{ strokeDashoffset: c * (1 - (active ? 0.71 : 0.02)) }}
              transition={{ duration: 1, ease: EASE }}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center font-mono text-[34px] font-semibold tnum text-fg">71</span>
        </div>
        <div className="space-y-1.5">
          <Badge variant="accent">Hire</Badge>
          <p className="text-[12px] text-fg-3">Sample report</p>
        </div>
      </div>
      <div className="space-y-4">
        {RUBRIC.map(([k, v], i) => (
          <div key={k}>
            <div className="mb-1.5 flex justify-between text-[12px]">
              <span className="text-fg-2">{k}</span>
              <span className="font-mono tnum text-fg-3">{Math.round(v * 100)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <motion.div
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, #A1A1AA, #8B5CF6)", transformOrigin: "left" }}
                initial={false}
                animate={{ scaleX: active ? v : 0.03 }}
                transition={{ duration: 0.9, ease: EASE, delay: active ? 0.1 + i * 0.07 : 0 }}
              />
            </div>
          </div>
        ))}
        <p className="rounded-control border border-border bg-black/20 px-3 py-2.5 text-[12px] leading-snug text-fg-2">
          <span className="text-fg">Top action:</span> state the trade-off before you name the tool.
        </p>
      </div>
    </div>
  );
}

const TABS = ["Interview room", "Results report"] as const;

export function ProductPreview() {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const [manual, setManual] = React.useState<number | null>(null);
  const auto = useStepLoop(2, 9000, inView && manual === null, 0);
  const tab = manual ?? auto;

  return (
    <Section id="product-preview" labelledBy="preview-title">
      <SectionHeader
        id="preview-title"
        eyebrow="Product"
        title="From the room to the report"
        description="A focused, distraction-free room while you talk. A clear, structured report when you hang up."
        align="center"
      />
      <Reveal>
        <div ref={ref} className="relative mx-auto max-w-4xl">
          <GlowBackdrop position="bottom" size={820} intensity={0.8} className="!-z-10" />
          <div role="tablist" aria-label="Product preview" className="mx-auto mb-4 flex w-fit gap-1 rounded-full border border-border bg-surface/70 p-1">
            {TABS.map((t, i) => (
              <button
                key={t}
                role="tab"
                id={`pp-tab-${i}`}
                aria-selected={tab === i}
                aria-controls="pp-panel"
                tabIndex={tab === i ? 0 : -1}
                onClick={() => setManual(i)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    const n = (i + 1) % 2;
                    setManual(n);
                    document.getElementById(`pp-tab-${n}`)?.focus();
                  }
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[13px] transition-colors duration-200",
                  tab === i ? "bg-white/[0.1] text-fg" : "text-fg-3 hover:text-fg",
                  focusRing,
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="glass overflow-hidden rounded-panel shadow-pop">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3" aria-hidden>
              <span className="size-2.5 rounded-full bg-white/10" />
              <span className="size-2.5 rounded-full bg-white/10" />
              <span className="size-2.5 rounded-full bg-white/10" />
              <span className="mx-auto rounded-md bg-black/30 px-10 py-1 font-mono text-[11px] text-fg-3">
                {tab === 0 ? "Interview room" : "Results report"}
              </span>
              <span className="w-10" />
            </div>
            <div id="pp-panel" role="tabpanel" aria-labelledby={`pp-tab-${tab}`} className="h-[540px] sm:h-[540px] md:h-[420px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  className="h-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  {tab === 0 ? <Room active={inView} /> : <Report active={inView} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
