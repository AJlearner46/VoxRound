"use client";
import * as React from "react";
import { classifyMicError, LevelTap, type MicError } from "@/lib/audio";

export type MicStatus = "idle" | "requesting" | "ready" | "error";

const SPEECH_THRESHOLD = 0.2;
const SPEECH_NEEDED_MS = 500;

/**
 * Local mic check. The level is written to `levelRef` inside a requestAnimationFrame loop;
 * React state only changes on discrete events (status, "heard you"), never per frame.
 * The stream is stopped when the component using this hook unmounts.
 */
export function useMicCheck() {
  const [status, setStatus] = React.useState<MicStatus>("idle");
  const [error, setError] = React.useState<MicError | null>(null);
  const [heard, setHeard] = React.useState(false);
  const levelRef = React.useRef(0);
  const streamRef = React.useRef<MediaStream | null>(null);
  const tapRef = React.useRef<LevelTap | null>(null);
  const rafRef = React.useRef(0);
  const aliveRef = React.useRef(true);
  const speechMs = React.useRef(0);
  const heardRef = React.useRef(false);

  const stop = React.useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    tapRef.current?.close();
    tapRef.current = null;
    levelRef.current = 0;
  }, []);

  const start = React.useCallback(async () => {
    if (streamRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("unsupported");
      setStatus("error");
      return;
    }
    setStatus("requesting");
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const tap = new LevelTap();
      tap.attach(stream);
      tapRef.current = tap;
      setStatus("ready");

      let last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(100, now - last);
        last = now;
        const lvl = tap.read();
        levelRef.current = lvl;
        if (!heardRef.current) {
          speechMs.current = lvl > SPEECH_THRESHOLD ? speechMs.current + dt : Math.max(0, speechMs.current - dt * 2);
          if (speechMs.current >= SPEECH_NEEDED_MS) {
            heardRef.current = true;
            setHeard(true);
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      if (!aliveRef.current) return;
      setError(classifyMicError(e));
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    aliveRef.current = true;
    const leave = () => stop();
    window.addEventListener("pagehide", leave);
    return () => {
      aliveRef.current = false;
      window.removeEventListener("pagehide", leave);
      stop();
    };
  }, [stop]);

  // If the permission is already granted, start without a prompt.
  React.useEffect(() => {
    let live = true;
    const perms = navigator.permissions;
    if (!perms?.query) return;
    perms
      .query({ name: "microphone" as PermissionName })
      .then((r) => {
        if (live && r.state === "granted") void start();
        else if (live && r.state === "denied") {
          setError("denied");
          setStatus("error");
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [start]);

  return { status, error, heard, levelRef, start };
}
