"use client";
import * as React from "react";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Full-screen centered message used for every non-call state of the room. */
export function RoomMessage({
  title,
  body,
  actions,
  orbSize = 96,
  className,
  role,
}: {
  title: string;
  body?: React.ReactNode;
  actions?: React.ReactNode;
  orbSize?: number;
  className?: string;
  role?: "alert" | "status";
}) {
  return (
    <div role={role} className={cn("flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center", className)}>
      <div className="opacity-50 saturate-50">
        <VoiceOrb state="idle" size={orbSize} label="" />
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-fg">{title}</h1>
        {body && <div className="text-[14px] leading-relaxed text-fg-2">{body}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center justify-center gap-3">{actions}</div>}
    </div>
  );
}

export function RoomSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading interview room" className="flex min-h-dvh flex-col">
      <div className="flex items-center justify-between px-6 py-4">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <Skeleton className="size-60 rounded-full" />
        <Skeleton className="h-5 w-32" />
      </div>
    </div>
  );
}
