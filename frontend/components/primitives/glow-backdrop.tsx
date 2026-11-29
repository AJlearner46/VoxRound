import { cn } from "@/lib/utils";

type Position = "top" | "center" | "bottom" | "top-left" | "top-right";

const POS: Record<Position, string> = {
  top: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2",
  center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  bottom: "left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2",
  "top-left": "left-0 top-0 -translate-x-1/3 -translate-y-1/3",
  "top-right": "right-0 top-0 translate-x-1/3 -translate-y-1/3",
};

/**
 * Soft violet radial glow. Place inside a `relative` parent; it's absolutely positioned,
 * non-interactive and sits behind siblings. Use behind the 1–2 most important things only.
 */
export function GlowBackdrop({
  position = "center",
  size = 640,
  intensity = 1,
  className,
}: {
  position?: Position;
  size?: number;
  /** 0..1.5 multiplier on the glow's alpha. */
  intensity?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute -z-10 rounded-full", POS[position], className)}
      style={{
        width: size,
        height: size,
        opacity: Math.min(1, intensity),
        background:
          "radial-gradient(circle, var(--accent-glow) 0%, rgba(139,92,246,0.12) 35%, rgba(192,38,211,0.04) 55%, transparent 70%)",
        filter: "blur(8px)",
      }}
    />
  );
}
