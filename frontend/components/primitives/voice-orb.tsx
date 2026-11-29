"use client";
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

export interface VoiceOrbProps {
  state?: OrbState;
  /** Audio amplitude 0..1. Only affects the orb while `listening` or `speaking`. */
  level?: number;
  /**
   * High-frequency alternative to `level`: pass a ref that your audio loop writes to.
   * The orb reads it in its own rAF loop, so the React tree never re-renders per audio frame.
   */
  levelRef?: React.RefObject<number>;
  /** Diameter in px. */
  size?: number;
  /** Accessible description. Defaults to the state name. */
  label?: string;
  className?: string;
}

/** Blob opacities + swirl speed per state. Tint shifts: idle balanced · listening teal · thinking violet · speaking magenta. */
const TINT: Record<OrbState, { violet: number; teal: number; magenta: number; spin: number; breathe: number }> = {
  idle:      { violet: 0.9, teal: 0.55, magenta: 0.55, spin: 56, breathe: 6.5 },
  listening: { violet: 0.4, teal: 1,    magenta: 0.25, spin: 30, breathe: 4 },
  thinking:  { violet: 1,   teal: 0.45, magenta: 0.5,  spin: 7,  breathe: 3 },
  speaking:  { violet: 0.55, teal: 0.3, magenta: 1,    spin: 16, breathe: 1.6 },
};

const LABEL: Record<OrbState, string> = {
  idle: "Voice orb, idle",
  listening: "Voice orb, listening",
  thinking: "Voice orb, thinking",
  speaking: "Voice orb, speaking",
};

const EASE = [0.4, 0, 0.2, 1] as const;

export function VoiceOrb({ state = "idle", level = 0, levelRef, size = 240, label, className }: VoiceOrbProps) {
  const reduced = useReducedMotion();
  const tint = TINT[state];
  const reactive = state === "listening" || state === "speaking";

  // Amplitude lives in motion values: updating them never re-renders React.
  const raw = useMotionValue(0);
  const amp = useSpring(raw, { stiffness: 260, damping: 32, mass: 0.6 });

  React.useEffect(() => {
    if (!levelRef) raw.set(reactive ? clamp01(level) : 0);
  }, [level, reactive, levelRef, raw]);

  React.useEffect(() => {
    if (!levelRef) return;
    let id = 0;
    const tick = () => {
      raw.set(reactive ? clamp01(levelRef.current ?? 0) : 0);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [levelRef, reactive, raw]);

  const bodyScale = useTransform(amp, [0, 1], [1, 1.09]);
  const haloOpacity = useTransform(amp, [0, 1], [0.55, 1]);
  const haloScale = useTransform(amp, [0, 1], [1, 1.18]);
  const rippleOpacity = useTransform(amp, [0, 1], [0.25, 1]);

  const blur = Math.round(size * 0.07);
  const blobT = { duration: 0.6, ease: EASE };

  return (
    <div
      role="img"
      aria-label={label ?? LABEL[state]}
      data-state={state}
      className={cn("relative isolate shrink-0 select-none", className)}
      style={{ width: size, height: size }}
    >
      {/* Halo: the only soft glow, behind the sphere */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -z-10 rounded-full"
        style={{
          inset: "-38%",
          opacity: haloOpacity,
          scale: reduced ? 1 : haloScale,
          background:
            "radial-gradient(circle, rgba(139,92,246,0.34) 0%, rgba(139,92,246,0.14) 32%, rgba(192,38,211,0.05) 52%, transparent 68%)",
        }}
      />

      {/* Listening ripples follow the mic */}
      {state === "listening" && !reduced && (
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 -z-0" style={{ opacity: rippleOpacity }}>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute inset-0 rounded-full border border-orb-teal/40"
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: [1, 1.55], opacity: [0.55, 0] }}
              transition={{ duration: 2.8, ease: "easeOut", repeat: Infinity, delay: i * 0.93 }}
            />
          ))}
        </motion.div>
      )}

      <motion.div className="absolute inset-0" style={{ scale: reduced ? 1 : bodyScale }}>
        <motion.div
          className="absolute inset-0"
          animate={reduced ? undefined : { scale: [1, state === "thinking" ? 1.02 : 1.035, 1] }}
          transition={{ duration: tint.breathe, ease: "easeInOut", repeat: Infinity }}
        >
          {/* Sphere */}
          <div
            className="absolute inset-0 overflow-hidden rounded-full"
            style={{
              background: "radial-gradient(circle at 32% 26%, #2B2340 0%, #120F1C 46%, #07060B 100%)",
              boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.10), inset 0 ${-size * 0.05}px ${size * 0.12}px rgba(94,234,212,0.10), 0 ${size * 0.12}px ${size * 0.3}px -${size * 0.1}px rgba(0,0,0,0.8)`,
            }}
          >
            {/* Swirling colour field */}
            <motion.div
              className="absolute inset-0"
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: tint.spin, ease: "linear", repeat: Infinity }}
            >
              <Blob t={blobT} opacity={tint.violet} blur={blur} color="var(--orb-violet)" style={{ left: "6%", top: "10%", width: "76%", height: "76%" }} />
              <Blob t={blobT} opacity={tint.teal} blur={blur} color="var(--orb-teal)" style={{ left: "38%", top: "42%", width: "58%", height: "58%" }} />
              <Blob t={blobT} opacity={tint.magenta} blur={blur} color="var(--orb-magenta)" style={{ left: "44%", top: "-4%", width: "50%", height: "50%" }} />
            </motion.div>

            {/* Glass depth: darken the limb, lift the rim */}
            <div
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: "radial-gradient(circle at 50% 42%, transparent 38%, rgba(5,5,6,0.55) 82%, rgba(5,5,6,0.85) 100%)" }}
            />
            {/* Specular highlight */}
            <div
              aria-hidden
              className="absolute rounded-full"
              style={{
                left: "13%",
                top: "7%",
                width: "46%",
                height: "30%",
                background: "radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 45%, transparent 72%)",
                filter: `blur(${Math.max(2, Math.round(size * 0.015))}px)`,
                transform: "rotate(-24deg)",
              }}
            />
            {/* Rim light */}
            <div
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: "radial-gradient(ellipse at 50% 108%, rgba(94,234,212,0.22) 0%, transparent 52%)" }}
            />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function Blob({
  color,
  opacity,
  blur,
  t,
  style,
}: {
  color: string;
  opacity: number;
  blur: number;
  t: { duration: number; ease: readonly number[] };
  style: React.CSSProperties;
}) {
  return (
    <motion.div
      aria-hidden
      className="absolute rounded-full mix-blend-screen"
      initial={false}
      animate={{ opacity }}
      transition={{ duration: t.duration, ease: t.ease as [number, number, number, number] }}
      style={{ ...style, background: `radial-gradient(circle, ${color} 0%, transparent 68%)`, filter: `blur(${blur}px)` }}
    />
  );
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
