"use client";
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Line } from "./use-interview-call";

export function TranscriptDrawer({
  open,
  onClose,
  lines,
  interim,
  botName,
}: {
  open: boolean;
  onClose: () => void;
  lines: Line[];
  interim: string;
  botName: string;
}) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const stick = React.useRef(true);

  React.useEffect(() => {
    const el = scroller.current;
    if (open && el && stick.current) el.scrollTop = el.scrollHeight;
  }, [lines, interim, open]);

  React.useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <aside
      aria-label="Transcript"
      inert={!open}
      className={cn(
        "glass fixed inset-y-0 right-0 z-40 flex w-full max-w-[400px] flex-col rounded-none border-y-0 border-r-0 bg-elevated/90 transition-transform duration-[280ms] ease-soft",
        open ? "translate-x-0" : "translate-x-full",
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-fg">Transcript</h2>
          <p className="text-[12px] text-fg-3">Saved automatically</p>
        </div>
        <Button ref={closeRef} variant="subtle" size="icon-sm" aria-label="Close transcript" onClick={onClose}>
          <X aria-hidden />
        </Button>
      </header>
      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-label="Conversation so far"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
        }}
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-5"
      >
        {lines.length === 0 && !interim && <p className="text-[14px] text-fg-3">The conversation will appear here as you talk.</p>}
        {lines.map((l) => (
          <div key={l.id} className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-3">{l.who === "me" ? "You" : botName}</span>
            <p className={cn("text-[14px] leading-relaxed", l.who === "me" ? "text-fg-2" : "text-fg")}>{l.text}</p>
          </div>
        ))}
        {interim && (
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-3">You</span>
            <p className="text-[14px] italic leading-relaxed text-fg-3">{interim}</p>
          </div>
        )}
      </div>
    </aside>
  );
}
