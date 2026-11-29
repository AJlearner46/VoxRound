"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { PipecatClient } from "@pipecat-ai/client-js";
import { API } from "@/lib/config";
import { getFreshToken, onAuthToken } from "@/lib/auth";
import { getSession } from "@/lib/api";
import { useCredits } from "@/lib/credits";
import { classifyMicError, LevelTap, median, requestWakeLock, type MicError } from "@/lib/audio";
import { titleCase } from "@/lib/format";
import type { OrbState } from "@/components/primitives/voice-orb";

export type CallPhase = "prestart" | "connecting" | "live" | "reconnecting" | "failed" | "permission" | "ending";
export type Line = { id: number; who: "bot" | "me"; text: string; seg?: string };
export type LatencyInfo = { last: number | null; median: number | null };

const RECONNECT_BACKOFF = [800, 2500, 5000];
const CONNECT_TIMEOUT_MS = 25_000;
const THINKING_TIMEOUT_MS = 12_000;
const HINT_SILENCE_MS = 3500;
const VOICE_LEVEL = 0.14;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Connecting took too long.")), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

type ServerMsg = { type?: string; stage?: string; done?: boolean; failed?: string; using?: string };

/**
 * Owns the whole live call: Pipecat client, audio taps, pipeline-event driven orb state,
 * transcript, stage, latency, reconnect and teardown.
 *
 * Perf contract: per-audio-frame data only ever lives in `levelRef` (written from one rAF loop).
 * React state changes only on discrete events (speech start/stop, transcript lines, stage ...).
 */
export function useInterviewCall({
  sessionId,
  autoStart,
  totalSeconds,
}: {
  sessionId: string;
  autoStart: boolean;
  totalSeconds: number;
}) {
  const router = useRouter();
  const { refresh } = useCredits();

  const [phase, setPhaseState] = React.useState<CallPhase>(autoStart ? "connecting" : "prestart");
  const [orb, setOrbState] = React.useState<OrbState>("idle");
  const [muted, setMuted] = React.useState(false);
  const [stage, setStage] = React.useState<string | null>(null);
  const [doneStages, setDoneStages] = React.useState<string[]>([]);
  const [latency, setLatency] = React.useState<LatencyInfo>({ last: null, median: null });
  const [transcript, setTranscript] = React.useState<Line[]>([]);
  const [interim, setInterim] = React.useState("");
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [hint, setHint] = React.useState(false);
  const [pausedNote, setPausedNote] = React.useState(false);
  const [micError, setMicError] = React.useState<MicError | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState("");

  const [micTap] = React.useState(() => new LevelTap());
  const [botTap] = React.useState(() => new LevelTap());
  const levelRef = React.useRef(0);
  const audioRef = React.useRef<HTMLAudioElement>(null);

  const clientRef = React.useRef<PipecatClient | null>(null);
  const headersRef = React.useRef<Headers | null>(null);
  const genRef = React.useRef(0);
  const phaseRef = React.useRef<CallPhase>(phase);
  const orbRef = React.useRef<OrbState>("idle");
  const mutedRef = React.useRef(false);
  const hintRef = React.useRef(false);
  const endingRef = React.useRef(false);
  const disposedRef = React.useRef(false);
  const startingRef = React.useRef(false);
  const recoveringRef = React.useRef(false);
  const startedAtRef = React.useRef<number | null>(null);
  const wrapupDoneRef = React.useRef(false);
  const userStoppedAt = React.useRef<number | null>(null);
  const latencies = React.useRef<number[]>([]);
  const transcriptRef = React.useRef<Line[]>([]);
  const lineId = React.useRef(0);
  const thinkingTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const pauseTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshRef = React.useRef(refresh);
  React.useEffect(() => {
    refreshRef.current = refresh;
  });

  const setPhase = React.useCallback((p: CallPhase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const setOrb = React.useCallback((s: OrbState) => {
    if (orbRef.current === s) return;
    orbRef.current = s;
    setOrbState(s);
  }, []);
  const clearThinking = React.useCallback(() => {
    if (thinkingTimer.current) clearTimeout(thinkingTimer.current);
    thinkingTimer.current = null;
  }, []);
  const commitTranscript = React.useCallback((next: Line[]) => {
    transcriptRef.current = next; // survives any UI state loss; the server also persists it
    setTranscript(next);
  }, []);

  // ------------------------------------------------------------------ teardown helpers
  const releaseMedia = React.useCallback(() => {
    micTap.close();
    botTap.close();
    levelRef.current = 0;
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.srcObject = null;
    }
  }, [micTap, botTap]);

  const dropClient = React.useCallback(() => {
    genRef.current++; // stale callbacks from the old client become no-ops
    const c = clientRef.current;
    clientRef.current = null;
    if (c) void Promise.resolve(c.disconnect()).catch(() => undefined);
  }, []);

  const leaveToReport = React.useCallback(() => {
    if (endingRef.current && phaseRef.current === "ending") return;
    endingRef.current = true;
    setPhase("ending");
    clearThinking();
    dropClient();
    releaseMedia();
    setTimeout(() => void refreshRef.current(), 1500);
    setTimeout(() => void refreshRef.current(), 7000);
    router.push(`/app/session/${sessionId}`);
  }, [clearThinking, dropClient, releaseMedia, router, sessionId, setPhase]);

  // ------------------------------------------------------------------ connect
  const attachLocal = React.useCallback(
    (track: MediaStreamTrack) => {
      if (!micTap.active) micTap.attach(new MediaStream([track]));
    },
    [micTap],
  );

  const attachBot = React.useCallback(
    (track: MediaStreamTrack) => {
      const stream = new MediaStream([track]);
      const el = audioRef.current;
      if (el) {
        el.srcObject = stream;
        void el.play().catch(() => undefined);
      }
      botTap.attach(stream);
    },
    [botTap],
  );

  const markLive = React.useCallback(() => {
    if (disposedRef.current || endingRef.current) return;
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
      setStartedAt(startedAtRef.current);
    }
    recoveringRef.current = false;
    setPhase("live");
    setOrb(orbRef.current === "idle" ? "listening" : orbRef.current);
    // Fallback if onTrackStarted fired before our callbacks were attached.
    try {
      const t = clientRef.current?.tracks();
      if (t?.local.audio) attachLocal(t.local.audio);
      if (t?.bot?.audio && !botTap.active) attachBot(t.bot.audio);
    } catch {
      /* tracks() unavailable: the onTrackStarted path covers it */
    }
  }, [attachBot, attachLocal, botTap, setOrb, setPhase]);

  // `recover` and `connectOnce` reference each other through a ref to avoid a cycle in hook deps.
  const recoverRef = React.useRef<() => Promise<void>>(async () => undefined);

  const connectOnce = React.useCallback(async () => {
    const token = await getFreshToken();
    if (!token) throw new Error("Your session expired. Sign in again to continue.");
    const headers = headersRef.current ?? (headersRef.current = new Headers());
    headers.set("Authorization", `Bearer ${token}`);

    dropClient();
    const gen = ++genRef.current;
    const stale = () => gen !== genRef.current || disposedRef.current;

    const [{ PipecatClient: Client }, { SmallWebRTCTransport }] = await Promise.all([
      import("@pipecat-ai/client-js"),
      import("@pipecat-ai/small-webrtc-transport"),
    ]);
    if (stale()) return;

    const client = new Client({
      transport: new SmallWebRTCTransport(),
      enableMic: true,
      callbacks: {
        onTrackStarted: (track, participant) => {
          if (stale() || track.kind !== "audio") return;
          if (participant?.local) attachLocal(track);
          else attachBot(track);
        },
        onTransportStateChanged: (s) => {
          if (stale()) return;
          if (s === "ready") markLive();
          else if ((s === "disconnected" || s === "error") && !endingRef.current) void recoverRef.current();
        },
        onDisconnected: () => {
          if (stale() || endingRef.current) return;
          void recoverRef.current();
        },
        onUserStartedSpeaking: () => {
          if (stale()) return;
          clearThinking();
          if (orbRef.current === "thinking") setOrb("listening");
          if (pauseTimer.current) clearTimeout(pauseTimer.current);
          setPausedNote(false);
        },
        onUserStoppedSpeaking: () => {
          if (stale()) return;
          userStoppedAt.current = performance.now();
          setInterim("");
          if (orbRef.current !== "speaking") {
            setOrb("thinking");
            clearThinking();
            thinkingTimer.current = setTimeout(() => {
              if (orbRef.current === "thinking") setOrb("listening");
            }, THINKING_TIMEOUT_MS);
          }
        },
        onBotStartedSpeaking: () => {
          if (stale()) return;
          clearThinking();
          setOrb("speaking");
          const t0 = userStoppedAt.current;
          userStoppedAt.current = null;
          if (t0 !== null) {
            const ms = Math.round(performance.now() - t0);
            if (ms > 0 && ms < 20_000) {
              latencies.current = [...latencies.current.slice(-8), ms];
              setLatency({ last: ms, median: median(latencies.current) });
            }
          }
        },
        onBotStoppedSpeaking: () => {
          if (stale()) return;
          if (orbRef.current === "speaking") setOrb("listening");
        },
        onBotInterrupted: () => {
          if (stale()) return;
          if (orbRef.current === "speaking") setOrb("listening");
        },
        onUserTranscript: (d) => {
          if (stale() || !d.text) return;
          if (!d.final) {
            setInterim(d.text);
            return;
          }
          setInterim("");
          commitTranscript([...transcriptRef.current, { id: ++lineId.current, who: "me", text: d.text }]);
        },
        onBotOutput: (d) => {
          if (stale()) return;
          const kind = String(d.aggregated_by ?? d.output_type ?? "");
          if (kind !== "sentence" || !d.text) return;
          // The same segment is reported several times (new / in-progress / completed): upsert by
          // segment_id instead of appending, and drop exact consecutive repeats.
          const segRaw = (d as { segment_id?: unknown }).segment_id;
          const seg = segRaw != null ? `s${String(segRaw)}` : undefined;
          const list = transcriptRef.current;
          if (seg) {
            const i = list.findIndex((x) => x.seg === seg);
            if (i >= 0) {
              const next = [...list];
              next[i] = { ...next[i], text: d.text };
              commitTranscript(next);
              return;
            }
          }
          const last = list[list.length - 1];
          if (last && last.who === "bot" && last.text === d.text) return;
          commitTranscript([...list, { id: ++lineId.current, who: "bot", text: d.text, seg }]);
        },
        onServerMessage: (data: unknown) => {
          if (stale()) return;
          const m = (data ?? {}) as ServerMsg;
          if (m.type === "stage" && m.stage) {
            setStage(m.stage);
            if (m.done) {
              setDoneStages((s) => (s.includes(m.stage as string) ? s : [...s, m.stage as string]));
              if (m.stage === "wrapup") wrapupDoneRef.current = true;
            }
          } else if (m.type === "provider_fallback") {
            toast(`Switched to ${m.using ? titleCase(m.using) : "a backup provider"} for faster replies`, { id: "provider-fallback" });
          } else if (m.type === "paused") {
            setPausedNote(true);
            if (pauseTimer.current) clearTimeout(pauseTimer.current);
            pauseTimer.current = setTimeout(() => setPausedNote(false), 12_000);
          } else if (m.type === "reconnected") {
            recoveringRef.current = false;
            if (phaseRef.current === "reconnecting") setPhase("live");
            toast("Reconnected", { id: "reconnected" });
          }
        },
        onDeviceError: () => {
          if (stale() || phaseRef.current === "live") return;
          setMicError("denied");
          setPhase("permission");
        },
        onError: () => {
          /* connection failures surface through connect() / transport state */
        },
      },
    });
    clientRef.current = client;
    await withTimeout(
      client.connect({
        webrtcRequestParams: { endpoint: `${API}/api/offer`, headers, requestData: { session_id: sessionId } },
      }),
      CONNECT_TIMEOUT_MS,
    );
    if (stale()) return;
    markLive();
  }, [attachBot, attachLocal, clearThinking, commitTranscript, dropClient, markLive, sessionId, setOrb, setPhase]);

  const recover = React.useCallback(async () => {
    if (recoveringRef.current || endingRef.current || disposedRef.current) return;
    if (phaseRef.current === "connecting" || phaseRef.current === "prestart" || phaseRef.current === "permission") return;
    const started = startedAtRef.current;
    const timeUp = started !== null && Date.now() - started >= totalSeconds * 1000 - 3000;
    if (wrapupDoneRef.current || timeUp) {
      leaveToReport();
      return;
    }
    recoveringRef.current = true;
    setPhase("reconnecting");
    for (let i = 0; i < RECONNECT_BACKOFF.length; i++) {
      setAttempt(i + 1);
      await sleep(RECONNECT_BACKOFF[i]);
      if (disposedRef.current || endingRef.current) return;
      try {
        const s = await getSession(sessionId);
        if (s.status !== "created" && s.status !== "live") {
          recoveringRef.current = false;
          leaveToReport();
          return;
        }
      } catch {
        /* offline or transient: still try to reconnect */
      }
      try {
        await connectOnce();
        if (disposedRef.current || endingRef.current) return;
        recoveringRef.current = false;
        return;
      } catch (e) {
        if (disposedRef.current || endingRef.current) return;
        setErrorMsg(e instanceof Error ? e.message : "Couldn't reconnect.");
      }
    }
    recoveringRef.current = false;
    dropClient();
    setPhase("failed");
  }, [connectOnce, dropClient, leaveToReport, sessionId, setPhase, totalSeconds]);

  React.useEffect(() => {
    recoverRef.current = recover;
  });

  const startCall = React.useCallback(async () => {
    if (startingRef.current || endingRef.current) return;
    startingRef.current = true;
    try {
      // Pre-flight the mic so permission problems get a clear screen instead of a half-open call.
      try {
        const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
        probe.getTracks().forEach((t) => t.stop());
      } catch (e) {
        if (disposedRef.current) return;
        setMicError(classifyMicError(e));
        setPhase("permission");
        return;
      }
      if (disposedRef.current) return;
      setPhase("connecting");
      setErrorMsg("");
      await connectOnce();
    } catch (e) {
      if (disposedRef.current || endingRef.current) return;
      const msg = e instanceof Error ? e.message : String(e ?? "");
      setErrorMsg(
        /409|already started/i.test(msg)
          ? "This interview was already started and can't be rejoined. Your transcript is saved."
          : msg || "Couldn't connect to the interviewer.",
      );
      dropClient();
      setPhase("failed");
    } finally {
      startingRef.current = false;
    }
  }, [connectOnce, dropClient, setPhase]);

  // ------------------------------------------------------------------ lifecycle
  const [begun, setBegun] = React.useState(autoStart);
  React.useEffect(() => {
    if (!begun) return;
    const t = setTimeout(() => void startCall(), 0);
    return () => clearTimeout(t);
  }, [begun, startCall]);

  React.useEffect(() => {
    disposedRef.current = false;
    // Keep the bearer fresh for renegotiation: update the SAME Headers instance in place.
    const setToken = (t: string) => headersRef.current?.set("Authorization", `Bearer ${t}`);
    const off = onAuthToken(setToken);
    const iv = setInterval(() => {
      void getFreshToken().then((t) => t && setToken(t));
    }, 60_000);
    const warn = (e: BeforeUnloadEvent) => {
      if (phaseRef.current === "live" || phaseRef.current === "reconnecting") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    const refreshFn = refreshRef;
    return () => {
      disposedRef.current = true;
      off();
      clearInterval(iv);
      window.removeEventListener("beforeunload", warn);
      if (thinkingTimer.current) clearTimeout(thinkingTimer.current);
      if (pauseTimer.current) clearTimeout(pauseTimer.current);
      dropClient();
      micTap.close();
      botTap.close();
      setTimeout(() => void refreshFn.current(), 2000);
    };
  }, [micTap, botTap, dropClient]);

  // Audio loop: one rAF drives the orb level, and the "take your time" hint. No React state per frame.
  const active = phase === "live" || phase === "reconnecting";
  React.useEffect(() => {
    if (!active) {
      levelRef.current = 0;
      return;
    }
    let id = 0;
    let last = performance.now();
    let voiceMs = 0;
    let lastVoice = 0;
    let answering = false;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const st = orbRef.current;
      const lvl = st === "speaking" ? botTap.read() : micTap.read();
      levelRef.current = lvl;

      if (st === "listening" && !mutedRef.current && phaseRef.current === "live") {
        if (lvl > VOICE_LEVEL) {
          voiceMs += dt;
          lastVoice = now;
          if (voiceMs > 300) answering = true;
          if (hintRef.current) {
            hintRef.current = false;
            setHint(false);
          }
        } else if (answering && now - lastVoice > HINT_SILENCE_MS && !hintRef.current) {
          hintRef.current = true;
          setHint(true);
        }
      } else {
        voiceMs = 0;
        answering = st === "listening" ? answering : false;
        if (hintRef.current && st !== "listening") {
          hintRef.current = false;
          setHint(false);
        }
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active, micTap, botTap]);

  // Best-effort wake lock while the call is up.
  React.useEffect(() => {
    if (phase !== "live") return;
    let release: () => void = () => undefined;
    let live = true;
    const acquire = () =>
      void requestWakeLock().then((r) => {
        if (live) {
          release();
          release = r;
        } else r();
      });
    acquire();
    const onVis = () => document.visibilityState === "visible" && acquire();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVis);
      release();
    };
  }, [phase]);

  // ------------------------------------------------------------------ actions
  const toggleMute = React.useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      clientRef.current?.enableMic(!next);
    } catch {
      /* ignore: UI state still reflects intent */
    }
    if (next && hintRef.current) {
      hintRef.current = false;
      setHint(false);
    }
  }, []);

  const requestPause = React.useCallback(() => {
    try {
      clientRef.current?.sendClientMessage("pause");
    } catch {
      return;
    }
    setPausedNote(true);
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    pauseTimer.current = setTimeout(() => setPausedNote(false), 12_000);
  }, []);

  const end = React.useCallback(async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    setPhase("ending");
    clearThinking();
    const c = clientRef.current;
    clientRef.current = null;
    genRef.current++;
    try {
      await c?.disconnect();
    } catch {
      /* already closed */
    }
    releaseMedia();
    setTimeout(() => void refreshRef.current(), 1500);
    setTimeout(() => void refreshRef.current(), 7000);
    router.push(`/app/session/${sessionId}`);
  }, [clearThinking, releaseMedia, router, sessionId, setPhase]);

  const retry = React.useCallback(() => {
    recoveringRef.current = false;
    startingRef.current = false;
    setAttempt(0);
    setErrorMsg("");
    void startCall();
  }, [startCall]);

  const begin = React.useCallback(() => setBegun(true), []);

  // Plain values/actions are grouped in `view`; the refs stay outside it so render code never touches `.current`.
  const view = {
    phase,
    orb: phase === "live" ? orb : "idle",
    muted,
    stage,
    doneStages,
    latency,
    transcript,
    interim,
    startedAt,
    hint,
    pausedNote,
    micError,
    attempt,
    errorMsg,
    toggleMute,
    requestPause,
    end,
    retry,
    begin,
  };
  return { view, levelRef, audioRef };
}
