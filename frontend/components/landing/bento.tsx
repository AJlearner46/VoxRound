import * as React from "react";
import { CornerDownRight, Lock, Download, Trash2 } from "lucide-react";
import { GlassCard } from "@/components/primitives/glass-card";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/marketing/reveal";
import { Section, SectionHeader } from "@/components/marketing/section";
import { cn } from "@/lib/utils";

function Tile({
  index,
  title,
  body,
  className,
  glow,
  children,
}: {
  index: number;
  title: string;
  body: string;
  className?: string;
  glow?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Reveal index={index} className={cn("h-full", className)}>
      <GlassCard glow={glow} padding="none" radius={glow ? "panel" : "card"} className="flex h-full flex-col overflow-hidden">
        <div className="flex-1 p-5 sm:p-6" aria-hidden>
          {children}
        </div>
        <div className="border-t border-border p-5 sm:p-6">
          <h3 className="text-[16px] tracking-[-0.02em] text-fg">{title}</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">{body}</p>
        </div>
      </GlassCard>
    </Reveal>
  );
}

const LINES = [
  { who: "Interviewer", t: "Walk me through how you would design the notification service.", me: false },
  { who: "You", t: "Fan-out on write for most users, with a queue per channel so one slow provider does not block the rest.", me: true },
  { who: "Interviewer", t: "You said fan-out on write. How does that behave for an account with ten million followers?", me: false },
];

function Transcript() {
  return (
    <div className="space-y-3">
      {LINES.map((l, i) => (
        <div key={i} className={cn("flex flex-col gap-1", l.me && "items-end")}>
          <span className="text-[11px] uppercase tracking-[0.12em] text-fg-3">{l.who}</span>
          <p
            className={cn(
              "max-w-[34ch] rounded-2xl border px-3.5 py-2.5 text-[13px] leading-snug",
              l.me ? "border-ring/30 bg-accent/15 text-fg" : "border-border bg-white/[0.03] text-fg-2",
            )}
          >
            {l.t}
          </p>
        </div>
      ))}
      <p className="flex items-center gap-2 pt-1 text-[12px] text-fg-3">
        <span className="size-1.5 rounded-full bg-orb-teal" /> Live captions, full transcript saved before scoring
      </p>
    </div>
  );
}

function FollowUps() {
  return (
    <div className="space-y-2.5 text-[12px]">
      <div className="rounded-control border border-border bg-black/20 px-3 py-2 text-fg-2">
        &ldquo;...we cache it in <span className="rounded bg-white/[0.08] px-1 text-fg">Redis</span>&rdquo;
      </div>
      <div className="flex items-center gap-2 pl-3 text-fg-3">
        <CornerDownRight className="size-3.5" /> detected: caching, invalidation
      </div>
      <div className="rounded-control border border-ring/30 bg-accent/15 px-3 py-2 text-fg">How do you invalidate it on write?</div>
    </div>
  );
}

const PERSONAS = [
  { n: "Friendly", c: "radial-gradient(circle at 30% 25%, #99F6E4, #0D9488 55%, #06201d)" },
  { n: "Strict", c: "radial-gradient(circle at 30% 25%, #C4B5FD, #6B4C8C 55%, #120F1C)" },
  { n: "Bar-raiser", c: "radial-gradient(circle at 30% 25%, #F0ABFC, #A21CAF 55%, #1c0620)" },
];

function Personas() {
  return (
    <div className="flex items-end justify-between gap-3">
      {PERSONAS.map((p) => (
        <div key={p.n} className="flex flex-1 flex-col items-center gap-2.5">
          <span className="size-12 rounded-full ring-1 ring-white/10" style={{ background: p.c }} />
          <span className="text-[12px] text-fg-2">{p.n}</span>
        </div>
      ))}
    </div>
  );
}

function Analytics() {
  // Illustrative sample: ideal pace band 130-160 wpm on a 80-200 scale.
  const lo = ((130 - 80) / 120) * 100;
  const hi = ((160 - 80) / 120) * 100;
  const me = ((148 - 80) / 120) * 100;
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-baseline justify-between text-[12px] text-fg-3">
          <span>Pace</span>
          <span>
            <span className="font-mono tnum text-fg">148</span> wpm
          </span>
        </div>
        <div className="relative h-2 rounded-full bg-white/[0.07]">
          <div className="absolute inset-y-0 rounded-full bg-white/[0.14]" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
          <div className="absolute -top-1 h-4 w-0.5 rounded bg-fg" style={{ left: `${me}%` }} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-fg-3">Fillers</span>
        {[
          ["um", 6],
          ["like", 4],
          ["so", 3],
        ].map(([w, n]) => (
          <Badge key={w} variant="outline" mono>
            {w} {n}
          </Badge>
        ))}
      </div>
      <p className="text-[11px] text-fg-3">Sample values</p>
    </div>
  );
}

function Models() {
  const rows = [
    ["LLM", "Groq / Gemini / Ollama"],
    ["STT", "Whisper / faster-whisper"],
    ["TTS", "Kokoro"],
  ];
  return (
    <div className="space-y-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between rounded-control border border-border bg-black/20 px-3 py-2 text-[12px]">
          <span className="font-mono text-fg-3">{k}</span>
          <span className="truncate pl-3 text-fg-2">{v}</span>
        </div>
      ))}
    </div>
  );
}

function Private() {
  const items = [
    [Lock, "Your sessions are tied to your account"],
    [Download, "Export everything you have stored"],
    [Trash2, "Delete a session or your account"],
  ] as const;
  return (
    <ul className="space-y-2.5">
      {items.map(([Icon, t]) => (
        <li key={t} className="flex items-center gap-2.5 text-[13px] text-fg-2">
          <Icon className="size-4 shrink-0 text-fg-3" /> {t}
        </li>
      ))}
    </ul>
  );
}

export function Bento() {
  return (
    <Section id="features" labelledBy="features-title">
      <SectionHeader
        id="features-title"
        eyebrow="Features"
        title="Built to feel like the real interview"
        description="Everything that makes a practice session useful: natural turn-taking, questions that follow your answers, and feedback you can act on."
      />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
        <Tile
          index={0}
          glow
          className="md:col-span-2 lg:col-span-4 lg:row-span-2"
          title="Live transcript, every word kept"
          body="Captions follow the conversation as it happens. The transcript is persisted before scoring runs, so a failed evaluation never loses your session."
        >
          <Transcript />
        </Tile>
        <Tile index={1} className="lg:col-span-2" title="Adaptive follow-ups" body="Each follow-up is generated from what you just said, not picked from a fixed list.">
          <FollowUps />
        </Tile>
        <Tile index={2} className="lg:col-span-2" title="Interviewer personas" body="Friendly, strict or a bar-raiser. Same role, different pressure.">
          <Personas />
        </Tile>
        <Tile index={3} className="lg:col-span-2" title="Speaking analytics" body="Words per minute, filler words, pauses and talk-time ratio.">
          <Analytics />
        </Tile>
        <Tile index={4} className="lg:col-span-2" title="Multi-model engine" body="Pick the LLM, speech-to-text and text-to-speech per session, or keep the defaults.">
          <Models />
        </Tile>
        <Tile index={5} className="lg:col-span-2" title="Private by default" body="Optional audio retention you control. Reports are private until you share a link.">
          <Private />
        </Tile>
      </div>
    </Section>
  );
}
