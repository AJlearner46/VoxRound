import { VoiceOrb } from "@/components/primitives/voice-orb";
import type { Persona } from "@/lib/types";

/** The base orb is violet/teal/magenta; each persona rotates or desaturates it. */
const TINT_FILTER: Record<Persona["tint"], string> = {
  violet: "none",
  teal: "hue-rotate(-95deg) saturate(1.1)",
  magenta: "hue-rotate(38deg) saturate(1.15)",
  silver: "saturate(0.08) brightness(1.15)",
};

export function PersonaOrb({ tint, size = 56, state = "idle" }: { tint: Persona["tint"]; size?: number; state?: "idle" | "speaking" }) {
  return (
    <span aria-hidden className="inline-flex shrink-0" style={{ filter: TINT_FILTER[tint] ?? "none" }}>
      <VoiceOrb state={state} size={size} label="" />
    </span>
  );
}
