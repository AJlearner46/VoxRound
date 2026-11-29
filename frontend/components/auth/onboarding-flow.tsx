"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/primitives/glass-card";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { MonoNumber } from "@/components/primitives/mono-number";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { patchMe } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FREE_CREDITS } from "@/lib/config";
import { ROLE_LABEL, type Level } from "@/lib/types";
import { cn, EASE, focusRing } from "@/lib/utils";
import { BootScreen } from "./protected-route";
import { Logo } from "./auth-layout";
import { FormError, safeNext } from "./form-bits";

const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: "junior", label: "Junior", hint: "0-2 years" },
  { id: "mid", label: "Mid", hint: "2-5 years" },
  { id: "senior", label: "Senior", hint: "5-9 years" },
  { id: "staff", label: "Staff+", hint: "9+ years" },
];

const STEPS = ["Target role", "Experience", "Microphone"] as const;

export function OnboardingFlow() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const reduced = useReducedMotion();
  const { user, status, setUser } = useAuth();
  const [step, setStep] = React.useState(0); // 3 = credits moment
  const [role, setRole] = React.useState("");
  const [level, setLevel] = React.useState<Level | "">("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "authed" && user?.onboarded && step < 3) router.replace(next);
  }, [status, user, step, next, router]);

  if (status !== "authed" || !user) return <BootScreen />;

  async function finish() {
    setBusy(true);
    setError("");
    try {
      const u = await patchMe({ target_role: role, level, onboarded: true });
      setUser(u);
      setStep(3);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const canNext = step === 0 ? !!role : step === 1 ? !!level : true;
  const slide = { initial: reduced ? false : { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.24, ease: EASE } } as const;

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-12">
      <GlowBackdrop size={900} intensity={0.45} className="left-1/2 top-[30%]" />
      <div className="flex w-full max-w-[560px] flex-col items-center gap-8">
        <Logo />

        {step < 3 && (
          <ol aria-label="Progress" className="flex items-center gap-3">
            {STEPS.map((s, i) => (
              <li key={s} aria-current={i === step ? "step" : undefined} className="flex items-center gap-3">
                <span className={cn("flex items-center gap-2 text-[13px]", i === step ? "text-fg" : i < step ? "text-fg-2" : "text-fg-3")}>
                  <span className={cn("grid size-5 place-items-center rounded-full border text-[11px] font-mono",
                    i < step ? "border-transparent bg-fg text-bg" : i === step ? "border-ring text-fg" : "border-border-strong")}>
                    {i < step ? <Check className="size-3" /> : i + 1}
                  </span>
                  <span className="hidden sm:inline">{s}</span>
                </span>
                {i < STEPS.length - 1 && <span aria-hidden className="h-px w-6 bg-border-strong sm:w-10" />}
              </li>
            ))}
          </ol>
        )}

        <GlassCard padding="lg" radius="panel" className="w-full">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.section key="role" {...slide} className="flex flex-col gap-6">
                <Heading title={`Welcome${user.name ? `, ${user.name.split(" ")[0]}` : ""}. What role are you aiming for?`} sub="We tailor questions and scoring to it. You can change it any time." />
                <div role="radiogroup" aria-label="Target role" className="grid grid-cols-2 gap-2.5">
                  {Object.entries(ROLE_LABEL).map(([id, label]) => (
                    <Choice key={id} selected={role === id} onSelect={() => setRole(id)}>{label}</Choice>
                  ))}
                </div>
              </motion.section>
            )}
            {step === 1 && (
              <motion.section key="level" {...slide} className="flex flex-col gap-6">
                <Heading title="How experienced are you?" sub="This sets the difficulty of follow-ups and the bar we score against." />
                <div role="radiogroup" aria-label="Experience level" className="grid grid-cols-2 gap-2.5">
                  {LEVELS.map((l) => (
                    <Choice key={l.id} selected={level === l.id} onSelect={() => setLevel(l.id)} hint={l.hint}>{l.label}</Choice>
                  ))}
                </div>
              </motion.section>
            )}
            {step === 2 && (
              <motion.section key="mic" {...slide} className="flex flex-col gap-6">
                <Heading title="Check your microphone" sub="Interviews are spoken, so we need to hear you. Audio is processed live; nothing is recorded unless you opt in." />
                <MicTest />
                <FormError message={error} />
              </motion.section>
            )}
            {step === 3 && (
              <motion.section key="credits" {...slide} className="flex flex-col items-center gap-6 py-4 text-center">
                <div className="relative grid place-items-center">
                  <GlowBackdrop size={420} className="left-1/2 top-1/2" />
                  <VoiceOrb state="speaking" level={0.25} size={120} label="" />
                </div>
                <div className="flex flex-col items-center gap-2">
                  <p className="text-[13px] text-fg-3">A little something to start</p>
                  <div className="flex items-baseline gap-2">
                    <MonoNumber value={user.credits || FREE_CREDITS} countUp prefix="◆ " className="text-[56px] font-medium leading-none tracking-[-0.05em] text-silver" />
                    <span className="text-[16px] text-fg-2">free credits</span>
                  </div>
                  <p className="max-w-xs text-[14px] leading-relaxed text-fg-2">
                    That is {user.credits || FREE_CREDITS} minutes of live interviewing, scorecard included.
                  </p>
                </div>
                <Button size="lg" onClick={() => router.replace(next)}>Start practicing <ArrowRight /></Button>
              </motion.section>
            )}
          </AnimatePresence>

          {step < 3 && (
            <div className="mt-8 flex items-center justify-between">
              <Button variant="subtle" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                <ArrowLeft /> Back
              </Button>
              {step < 2 ? (
                <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>Continue <ArrowRight /></Button>
              ) : (
                <Button onClick={finish} loading={busy}>Finish</Button>
              )}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.03em] text-fg">{title}</h1>
      <p className="text-[14px] leading-relaxed text-fg-2">{sub}</p>
    </div>
  );
}

function Choice({ selected, onSelect, hint, children }: { selected: boolean; onSelect: () => void; hint?: string; children: React.ReactNode }) {
  return (
    <button
      type="button" role="radio" aria-checked={selected} onClick={onSelect}
      className={cn(
        "flex flex-col items-start gap-0.5 rounded-control border px-4 py-3 text-left text-[14px] font-medium transition-[background-color,border-color] duration-200 ease-soft",
        selected ? "border-ring/60 bg-accent/15 text-fg" : "border-border-strong bg-surface-2/60 text-fg-2 hover:border-white/25 hover:text-fg",
        focusRing,
      )}
    >
      {children}
      {hint && <span className="font-mono text-[11px] font-normal text-fg-3">{hint}</span>}
    </button>
  );
}

/** Live mic meter. Level is written straight to the DOM from rAF, never through React state. */
function MicTest() {
  const bar = React.useRef<HTMLDivElement>(null);
  const [state, setState] = React.useState<"idle" | "asking" | "live" | "heard" | "denied">("idle");
  const stop = React.useRef<() => void>(() => {});

  React.useEffect(() => () => stop.current(), []);

  async function start() {
    setState("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      let raf = 0;
      let loud = 0;
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const level = Math.min(1, Math.sqrt(sum / buf.length) * 4);
        if (bar.current) bar.current.style.transform = `scaleX(${level})`;
        loud = level > 0.18 ? loud + 1 : Math.max(0, loud - 1);
        if (loud > 18) setState((s) => (s === "live" ? "heard" : s));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      stop.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
      };
      setState("live");
    } catch {
      setState("denied");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 rounded-control border border-border-strong bg-surface-2/60 p-4">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full border", state === "heard" ? "border-success/40 text-success" : "border-border-strong text-fg-2")}>
          {state === "denied" ? <MicOff className="size-4" /> : state === "heard" ? <Check className="size-4" /> : <Mic className="size-4" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div ref={bar} className="h-full origin-left scale-x-0 rounded-full bg-[linear-gradient(90deg,#8E8E96,#A78BFA)]" />
          </div>
          <p className="text-[13px] text-fg-2" aria-live="polite">
            {state === "idle" && "Allow microphone access, then say a few words."}
            {state === "asking" && "Waiting for permission..."}
            {state === "live" && "Listening. Say hello."}
            {state === "heard" && "Sounds good. We can hear you clearly."}
            {state === "denied" && "Microphone blocked. Allow it in your browser's site settings, then retry."}
          </p>
        </div>
        {(state === "idle" || state === "denied") && <Button size="sm" variant="ghost" onClick={start}>{state === "denied" ? "Retry" : "Test mic"}</Button>}
      </div>
      <p className="text-[12px] text-fg-3">You can skip this and test again before any interview.</p>
    </div>
  );
}
