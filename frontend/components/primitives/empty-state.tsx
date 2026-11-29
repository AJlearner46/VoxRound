import * as React from "react";
import { cn } from "@/lib/utils";
import { VoiceOrb } from "./voice-orb";

/** Dim, static orb + one clear action. Never a blank panel. */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  /** Exactly one primary action. */
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-5 rounded-card border border-dashed border-border-strong bg-surface/40 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="opacity-45 saturate-50">
        <VoiceOrb state="idle" size={72} label="" />
      </div>
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-fg">{title}</h3>
        {description && <p className="text-[14px] leading-relaxed text-fg-2">{description}</p>}
      </div>
      {action}
    </div>
  );
}
