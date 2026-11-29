import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Soft violet glow ring: use for the single focal card on a page. */
  glow?: boolean;
  /** Accent border (e.g. "Most popular" pack). */
  highlighted?: boolean;
  /** Lighten on hover; use for clickable cards. */
  interactive?: boolean;
  /** 16 (cards) or 24 (hero panels). */
  radius?: "card" | "panel";
  padding?: "none" | "sm" | "md" | "lg";
}

const PAD = { none: "", sm: "p-4", md: "p-6", lg: "p-8" } as const;

/** Frosted graphite panel: 60% surface, 16px blur, 1px border, inner top highlight. */
export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, glow, highlighted, interactive, radius = "card", padding = "md", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "glass relative",
        radius === "card" ? "rounded-card" : "rounded-panel",
        PAD[padding],
        glow && "shadow-[inset_0_1px_0_var(--highlight),0_0_0_1px_rgba(139,92,246,0.22),0_0_48px_-10px_var(--accent-glow)]",
        highlighted && "border-ring/50",
        interactive &&
          "transition-[background-color,border-color,transform] duration-200 ease-soft hover:border-border-strong hover:bg-surface-2/70 hover:-translate-y-px",
        className,
      )}
      {...props}
    />
  ),
);
GlassCard.displayName = "GlassCard";
