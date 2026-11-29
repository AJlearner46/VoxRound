"use client";
import * as React from "react";
import Link from "next/link";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function PanelMessage({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 py-20 text-center">
      <div className="opacity-50 saturate-50">
        <VoiceOrb state="idle" size={88} label="" />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-fg">{title}</h1>
        <p className="text-[14px] leading-relaxed text-fg-2">{body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  );
}

export function ReportNotFound({ backHref = "/app/history", backLabel = "Back to History" }: { backHref?: string; backLabel?: string }) {
  return (
    <PanelMessage title="Report not found" body="This report doesn't exist, was deleted, or the link was revoked.">
      <Button asChild>
        <Link href={backHref}>{backLabel}</Link>
      </Button>
    </PanelMessage>
  );
}

export function ReportError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <PanelMessage title="Couldn't load this report" body={message}>
      <Button onClick={onRetry}>Try again</Button>
    </PanelMessage>
  );
}

export function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading report">
      <Skeleton className="h-56 w-full rounded-panel" />
      <Skeleton className="h-40 w-full rounded-card" />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Skeleton className="h-80 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </div>
  );
}
