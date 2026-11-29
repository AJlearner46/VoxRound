"use client";
import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { MIC_ERROR_COPY } from "@/lib/audio";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, TYPE_LABEL, type SessionDetail } from "@/lib/types";
import { titleCase } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { Captions } from "./captions";
import { ControlDock } from "./control-dock";
import { EndDialog } from "./end-dialog";
import { RoomMessage } from "./screens";
import { Countdown, LatencyIndicator, StageTrack } from "./top-bar";
import { TranscriptDrawer } from "./transcript-drawer";
import { useInterviewCall } from "./use-interview-call";

function subscribeSize(cb: () => void) {
  const qs = [window.matchMedia("(min-width: 640px)"), window.matchMedia("(min-width: 1280px)"), window.matchMedia("(min-height: 760px)")];
  qs.forEach((q) => q.addEventListener("change", cb));
  return () => qs.forEach((q) => q.removeEventListener("change", cb));
}
function sizeSnapshot() {
  const tall = window.matchMedia("(min-height: 760px)").matches;
  if (window.matchMedia("(min-width: 1280px)").matches) return tall ? 380 : 280;
  if (window.matchMedia("(min-width: 640px)").matches) return tall ? 320 : 240;
  return tall ? 240 : 180;
}
const useOrbSize = () => React.useSyncExternalStore(subscribeSize, sizeSnapshot, () => 280);

export function RoomView({ session, stages, personaName }: { session: SessionDetail; stages: string[]; personaName: string }) {
  const { user } = useAuth();
  const cfg = session.config;
  const totalSeconds = cfg.minutes * 60;
  const orbSize = useOrbSize();

  // Browsers block audio autoplay without a prior gesture (e.g. a hard reload straight into the room).
  const [autoStart] = React.useState(() => {
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    return ua ? ua.hasBeenActive : true;
  });
  const { view: call, levelRef, audioRef } = useInterviewCall({ sessionId: session.id, autoStart, totalSeconds });

  const [captions, setCaptions] = React.useState(user?.preferences.captions !== false);
  const [drawer, setDrawer] = React.useState(false);
  const [endOpen, setEndOpen] = React.useState(false);
  const transcriptBtn = React.useRef<HTMLButtonElement>(null);

  const inCall = call.phase === "live" || call.phase === "reconnecting";
  const live = call.phase === "live";

  const closeDrawer = () => {
    setDrawer(false);
    requestAnimationFrame(() => transcriptBtn.current?.focus());
  };

  const onKey = React.useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const t = e.target as HTMLElement | null;
    if (t && (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable)) return;
    if (endOpen) return; // the dialog owns Esc while open
    const k = e.key.toLowerCase();
    if (k === "m" && live) call.toggleMute();
    else if (k === "c") setCaptions((c) => !c);
    else if (k === "t") (drawer ? closeDrawer : () => setDrawer(true))();
    else if (e.key === "Escape" && inCall) setEndOpen(true);
    else return;
    e.preventDefault();
  });
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ---------------------------------------------------------------- non-call screens
  if (call.phase === "permission") {
    const copy = MIC_ERROR_COPY[call.micError ?? "unknown"];
    return (
      <RoomMessage
        role="alert"
        title={copy.title}
        body={
          <>
            <p>{copy.body}</p>
            <p className="mt-2 text-fg-3">Nothing is recorded until the interview starts.</p>
          </>
        }
        actions={
          <>
            <Button onClick={call.retry}>Try again</Button>
            <Button asChild variant="ghost">
              <Link href="/app/new">Back to setup</Link>
            </Button>
          </>
        }
      />
    );
  }
  if (call.phase === "prestart") {
    return (
      <RoomMessage
        title="Ready when you are"
        orbSize={140}
        body={`${personaName} will start as soon as you join. Use headphones if you can, and speak naturally.`}
        actions={
          <Button size="lg" onClick={call.begin}>
            Join interview
          </Button>
        }
      />
    );
  }

  const degraded = call.phase === "reconnecting" || call.phase === "failed";
  const status =
    call.phase === "connecting"
      ? "Connecting..."
      : call.phase === "ending"
        ? "Wrapping up..."
        : call.orb === "speaking"
          ? `${personaName} is speaking`
          : call.orb === "thinking"
            ? "Thinking..."
            : call.muted
              ? "Mic muted"
              : "Listening...";
  const note = call.pausedNote ? "Paused. The interviewer will wait until you speak." : call.hint ? "Take your time, still listening." : "";

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-bg">
      <audio ref={audioRef} autoPlay />

      <header className="relative z-10 flex flex-col gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 truncate text-[13px] text-fg-2">
            {ROLE_LABEL[cfg.role] ?? titleCase(cfg.role)} <span className="text-fg-3">·</span> {titleCase(cfg.level)}{" "}
            <span className="text-fg-3">·</span> {cfg.interview_type ? TYPE_LABEL[cfg.interview_type] : "Mixed"}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <LatencyIndicator latency={call.latency} phase={call.phase} />
            <Countdown startedAt={call.startedAt} totalSeconds={totalSeconds} />
          </div>
        </div>
        <div className="flex justify-center">
          <StageTrack stages={stages} current={call.stage} done={call.doneStages} />
        </div>
      </header>

      <main className="relative z-0 flex flex-1 flex-col items-center justify-center gap-5 px-4 pb-32 pt-2">
        <div className={cn("transition-[opacity,filter] duration-300 ease-soft", degraded && "opacity-30 blur-[2px]")}>
          <VoiceOrb
            state={call.orb}
            levelRef={levelRef}
            size={orbSize}
            label={`${personaName}, voice interviewer. ${status}`}
          />
        </div>
        <p role="status" aria-live="polite" className="h-7 text-[16px] font-medium tracking-[-0.01em] text-fg-2">
          {status}
        </p>
        <Captions lines={call.transcript} interim={call.interim} botName={personaName} visible={captions && inCall} />
        <p aria-live="polite" className={cn("h-5 text-[13px] text-fg-3 transition-opacity duration-300", note ? "opacity-100" : "opacity-0")}>
          {note}
        </p>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <ControlDock
          muted={call.muted}
          captions={captions}
          transcriptOpen={drawer}
          disabled={!live}
          onMute={call.toggleMute}
          onCaptions={() => setCaptions((c) => !c)}
          onTranscript={() => (drawer ? closeDrawer() : setDrawer(true))}
          onPause={call.requestPause}
          onEnd={() => setEndOpen(true)}
          transcriptRef={transcriptBtn}
        />
      </div>

      <TranscriptDrawer open={drawer} onClose={closeDrawer} lines={call.transcript} interim={call.interim} botName={personaName} />
      <EndDialog open={endOpen} onOpenChange={setEndOpen} onConfirm={() => void call.end()} />

      {call.phase === "reconnecting" && (
        <div role="alert" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-bg/60 text-center backdrop-blur-sm">
          <p className="text-[20px] font-semibold tracking-[-0.02em] text-fg">Reconnecting...</p>
          <p className="text-[14px] text-fg-2">
            Attempt <span className="font-mono tnum">{Math.max(1, call.attempt)}</span> of <span className="font-mono tnum">3</span>. Your transcript is safe.
          </p>
        </div>
      )}

      {call.phase === "failed" && (
        <div className="absolute inset-0 z-30 bg-bg/80 backdrop-blur-sm">
          <RoomMessage
            role="alert"
            title="We couldn't reconnect"
            orbSize={72}
            body={call.errorMsg || "The connection to the interviewer dropped. Your transcript so far is saved."}
            actions={
              <>
                <Button onClick={call.retry}>Try again</Button>
                <Button asChild variant="ghost">
                  <Link href={`/app/session/${session.id}`}>Go to report</Link>
                </Button>
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
