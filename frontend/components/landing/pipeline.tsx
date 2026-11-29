"use client";
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { GlassCard } from "@/components/primitives/glass-card";
import { Reveal } from "@/components/marketing/reveal";
import { Section, SectionHeader } from "@/components/marketing/section";
import { cn } from "@/lib/utils";

/**
 * Per-stage figures are DESIGN TARGETS (docs/ARCHITECTURE.md latency path), not measurements.
 * Policy "<1 ms" is a property of the rule-based code, not a network call.
 */
const NODES: { name: string; sub: string; target?: string }[] = [
  { name: "Mic", sub: "WebRTC audio" },
  { name: "VAD + Smart Turn", sub: "end of speech", target: "~200" },
  { name: "STT", sub: "final transcript", target: "~150" },
  { name: "Policy + LangGraph", sub: "what to ask next", target: "<1" },
  { name: "LLM", sub: "first token", target: "~300" },
  { name: "TTS", sub: "first audio", target: "~150" },
  { name: "Speaker", sub: "streamed back" },
];

function Connector({ delay }: { delay: number }) {
  const reduced = useReducedMotion();
  return (
    <span aria-hidden className="relative block h-7 w-px shrink-0 self-center bg-border-strong lg:h-px lg:w-full lg:min-w-4 lg:flex-1">
      {!reduced && (
        <>
          <motion.span
            className="absolute -left-[1.5px] size-1 rounded-full bg-orb-teal shadow-[0_0_8px_var(--orb-teal)] lg:hidden"
            animate={{ y: [0, 28], opacity: [0, 1, 0] }}
            transition={{ duration: 1.6, ease: "linear", repeat: Infinity, delay }}
          />
          <motion.span
            className="absolute -top-[1.5px] hidden size-1 rounded-full bg-orb-teal shadow-[0_0_8px_var(--orb-teal)] lg:block"
            animate={{ left: ["0%", "100%"], opacity: [0, 1, 0] }}
            transition={{ duration: 1.6, ease: "linear", repeat: Infinity, delay }}
          />
        </>
      )}
    </span>
  );
}

const SWAP = [
  ["LLM", ["Groq", "Gemini", "Ollama"]],
  ["STT", ["Whisper", "faster-whisper"]],
  ["TTS", ["Kokoro"]],
] as const;

export function Pipeline() {
  return (
    <Section id="under-the-hood" labelledBy="hood-title">
      <SectionHeader
        id="hood-title"
        eyebrow="Under the hood"
        title="A streaming pipeline, built around the pause"
        description="Audio flows through the loop as a stream: each stage hands off as soon as it has something. Scoring never sits on this path."
      />
      <Reveal>
        <GlassCard padding="none" radius="panel" className="p-5 sm:p-8">
          <p className="mb-6 flex items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-fg-3">
            <span className="size-1.5 rounded-full bg-orb-teal" /> Live call, hot path
          </p>
          <ol className="flex flex-col items-stretch lg:flex-row lg:items-center">
            {NODES.map((n, i) => (
              <React.Fragment key={n.name}>
                <li className="shrink-0 lg:w-[118px]">
                  <div className="flex items-center justify-between gap-3 rounded-control border border-border-strong bg-white/[0.03] px-3 py-2.5 lg:h-[92px] lg:flex-col lg:items-start lg:justify-between">
                    <div>
                      <p className="text-[13px] font-medium leading-tight text-fg">{n.name}</p>
                      <p className="mt-0.5 text-[11px] text-fg-3">{n.sub}</p>
                    </div>
                    {n.target && (
                      <p className="font-mono text-[12px] tnum text-fg-2">
                        {n.target}
                        <span className="text-fg-3"> ms</span>
                      </p>
                    )}
                  </div>
                </li>
                {i < NODES.length - 1 && (
                  <li aria-hidden className={cn("flex justify-center lg:flex-1 lg:px-1")}>
                    <Connector delay={i * 0.22} />
                  </li>
                )}
              </React.Fragment>
            ))}
          </ol>

          <div className="mt-6 flex flex-col gap-1 border-t border-border pt-5 sm:flex-row sm:items-baseline sm:justify-between">
            <p className="text-[14px] text-fg-2">
              End of speech to first audio, summed:{" "}
              <span className="font-mono tnum text-fg">~800 ms</span>
            </p>
            <p className="text-[12px] text-fg-3">
              Design targets, not measurements. We have not published latency numbers yet.
            </p>
          </div>

          <div className="mt-8 rounded-card border border-dashed border-border-strong p-4 sm:p-5">
            <p className="mb-4 flex items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-fg-3">After the call, off the hot path</p>
            <div className="flex flex-col gap-2 text-[13px] text-fg-2 sm:flex-row sm:items-center sm:gap-3">
              {["Transcript saved", "Rubric scoring", "Stronger answers", "Report"].map((s, i, a) => (
                <React.Fragment key={s}>
                  <span className="rounded-control border border-border bg-black/20 px-3 py-2">{s}</span>
                  {i < a.length - 1 && <span aria-hidden className="hidden h-px w-5 bg-border-strong sm:block" />}
                </React.Fragment>
              ))}
            </div>
          </div>
        </GlassCard>
      </Reveal>

      <Reveal index={1}>
        <div className="mt-8 grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h3 className="text-[16px] tracking-[-0.02em] text-fg">Swap any model</h3>
            <p className="mt-2 max-w-md text-[14px] leading-relaxed text-fg-2">
              Every provider sits behind a registry. Choose the LLM, speech-to-text and text-to-speech per session. If an LLM call fails before the
              first token, it falls back to the next provider.
            </p>
            <dl className="mt-4 space-y-2">
              {SWAP.map(([k, vs]) => (
                <div key={k} className="flex items-baseline gap-4 text-[14px]">
                  <dt className="w-10 font-mono text-[12px] text-fg-3">{k}</dt>
                  <dd className="text-fg-2">{vs.join("  /  ")}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="text-[16px] tracking-[-0.02em] text-fg">What we mean by &ldquo;typical&rdquo;</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-fg-2">
              Typical figures vary by provider, region and load. Hosted speech models usually return a final transcript within a few hundred
              milliseconds, and fast hosted LLMs usually stream a first token in the low hundreds. We will replace targets with measured p50 and p95
              once we have them.
            </p>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
