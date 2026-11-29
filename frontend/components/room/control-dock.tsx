"use client";
import * as React from "react";
import { Captions, FileText, Hand, Mic, MicOff, PhoneOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function Tip({ label, kbd, children }: { label: string; kbd?: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="flex items-center gap-2">
        {label}
        {kbd && <Kbd>{kbd}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export function ControlDock({
  muted,
  captions,
  transcriptOpen,
  disabled,
  onMute,
  onCaptions,
  onTranscript,
  onPause,
  onEnd,
  transcriptRef,
}: {
  muted: boolean;
  captions: boolean;
  transcriptOpen: boolean;
  disabled: boolean;
  onMute: () => void;
  onCaptions: () => void;
  onTranscript: () => void;
  onPause: () => void;
  onEnd: () => void;
  transcriptRef: React.Ref<HTMLButtonElement>;
}) {
  const toggle = (on: boolean, danger = false) =>
    cn("size-11 rounded-full", on && (danger ? "bg-danger/15 text-danger hover:bg-danger/20 hover:text-danger" : "bg-white/[0.1] text-fg"));

  return (
    <div role="toolbar" aria-label="Call controls" className="glass pointer-events-auto flex items-center gap-1 rounded-full p-1.5 shadow-pop">
      <Tip label={muted ? "Unmute" : "Mute"} kbd="M">
        <Button
          variant="subtle"
          size="icon"
          aria-label={muted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={muted}
          disabled={disabled}
          onClick={onMute}
          className={toggle(muted, true)}
        >
          {muted ? <MicOff aria-hidden /> : <Mic aria-hidden />}
        </Button>
      </Tip>
      <Tip label={captions ? "Hide captions" : "Show captions"} kbd="C">
        <Button variant="subtle" size="icon" aria-label="Captions" aria-pressed={captions} onClick={onCaptions} className={toggle(captions)}>
          <Captions aria-hidden />
        </Button>
      </Tip>
      <Tip label="Transcript" kbd="T">
        <Button
          ref={transcriptRef}
          variant="subtle"
          size="icon"
          aria-label="Transcript"
          aria-pressed={transcriptOpen}
          aria-expanded={transcriptOpen}
          onClick={onTranscript}
          className={toggle(transcriptOpen)}
        >
          <FileText aria-hidden />
        </Button>
      </Tip>
      <span aria-hidden className="mx-1 h-6 w-px bg-border-strong" />
      <Tip label="Ask the interviewer to wait">
        <Button variant="subtle" disabled={disabled} onClick={onPause} aria-label="I need a moment" className="h-11 rounded-full px-3 sm:px-4">
          <Hand aria-hidden />
          <span className="hidden sm:inline">I need a moment</span>
        </Button>
      </Tip>
      <Tip label="End interview" kbd="Esc">
        <Button variant="danger" onClick={onEnd} aria-label="End interview" className="h-11 rounded-full px-3 sm:px-4">
          <PhoneOff aria-hidden />
          <span className="hidden sm:inline">End</span>
        </Button>
      </Tip>
    </div>
  );
}
