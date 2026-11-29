"use client";
import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { GlassCard } from "@/components/primitives/glass-card";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { cn, focusRing } from "@/lib/utils";
import { FREE_CREDITS } from "@/lib/config";
import { useCta } from "@/components/marketing/use-cta";
import { SculptureFallback } from "./sculpture-fallback";

const Sculpture = dynamic(() => import("./sculpture"), { ssr: false });

function useMedia(query: string) {
  return React.useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let webglCache: boolean | null = null;
function hasWebGL() {
  if (webglCache === null) {
    try {
      const c = document.createElement("canvas");
      webglCache = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
}
const noopSubscribe = () => () => {};

export function HeroVisual() {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const wide = useMedia("(min-width: 768px)");
  const webgl = React.useSyncExternalStore(noopSubscribe, hasWebGL, () => false);
  const seen = useInView(ref, { once: true, margin: "100px" });
  const visible = useInView(ref);
  const [ready, setReady] = React.useState(false);
  const { startHref } = useCta();

  const enable3d = wide && !reduced && webgl;

  return (
    <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[560px]">
      {/* Violet glow behind the orb */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[62%] -z-10 size-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "radial-gradient(circle, var(--accent-glow) 0%, rgba(139,92,246,0.1) 40%, transparent 70%)" }}
      />
      <SculptureFallback />
      {enable3d && seen && (
        <div className={cn("absolute inset-0 transition-opacity duration-300", ready ? "opacity-100" : "opacity-0")}>
          <Sculpture visible={visible} onReady={() => setReady(true)} />
        </div>
      )}

      <motion.div
        className="absolute inset-x-[6%] bottom-[5%] sm:inset-x-[14%]"
        animate={reduced ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 7, ease: "easeInOut", repeat: Infinity }}
      >
        <Link
          href={startHref}
          aria-label="Talk to the interviewer: start a free interview"
          className={cn("group block rounded-panel", focusRing)}
        >
          <GlassCard radius="panel" padding="none" glow className="flex items-center gap-4 p-4 transition-colors duration-200 group-hover:border-border-strong sm:gap-5 sm:p-5">
            <VoiceOrb state="idle" size={72} label="Voice orb" />
            <div className="min-w-0">
              <p className="text-[15px] font-medium tracking-[-0.015em] text-fg">Talk to the interviewer</p>
              <p className="mt-0.5 text-[13px] text-fg-2">
                Start a voice session. <span className="font-mono tnum text-fg">{FREE_CREDITS}</span> credits free on signup.
              </p>
            </div>
          </GlassCard>
        </Link>
      </motion.div>
    </div>
  );
}
