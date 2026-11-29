"use client";
/**
 * Web Audio helpers shared by the wizard mic check and the interview room.
 * Everything here is allocation-light and meant to be polled from requestAnimationFrame:
 * never push the result into React state per frame.
 */

type AudioCtor = typeof AudioContext;

function audioCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** RMS of a time-domain byte buffer (0..1), then shaped so conversational speech lands around 0.3..0.9. */
export function shapeLevel(rms: number): number {
  const v = Math.min(1, rms * 3.2);
  return Math.pow(v, 0.75);
}

/**
 * An AnalyserNode tapped onto a MediaStream. It is NOT connected to the destination, so it adds
 * no audio of its own and cannot introduce latency into playback or capture.
 */
export class LevelTap {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private buf: Uint8Array<ArrayBuffer> | null = null;
  private smoothed = 0;

  /** Returns false when Web Audio is unavailable or the stream has no audio. */
  attach(stream: MediaStream): boolean {
    this.close();
    const Ctor = audioCtor();
    if (!Ctor || stream.getAudioTracks().length === 0) return false;
    try {
      const ctx = new Ctor();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.4;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      this.ctx = ctx;
      this.analyser = analyser;
      this.source = source;
      this.buf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
      return true;
    } catch {
      this.close();
      return false;
    }
  }

  /** Current level 0..1 with a fast attack and a slower release. Cheap enough to call every frame. */
  read(): number {
    const a = this.analyser;
    const buf = this.buf;
    if (!a || !buf) return 0;
    a.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = (buf[i] - 128) / 128;
      sum += v * v;
    }
    const target = shapeLevel(Math.sqrt(sum / buf.length));
    this.smoothed = target > this.smoothed ? target : this.smoothed * 0.86 + target * 0.14;
    return this.smoothed;
  }

  get active(): boolean {
    return this.analyser !== null;
  }

  close() {
    try {
      this.source?.disconnect();
    } catch {
      /* already disconnected */
    }
    if (this.ctx && this.ctx.state !== "closed") void this.ctx.close().catch(() => undefined);
    this.ctx = null;
    this.analyser = null;
    this.source = null;
    this.buf = null;
    this.smoothed = 0;
  }
}

export type MicError = "denied" | "no-device" | "unsupported" | "busy" | "unknown";

export function classifyMicError(e: unknown): MicError {
  const name = (e as { name?: string } | null)?.name ?? "";
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "DevicesNotFoundError") return "no-device";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  if (name === "TypeError") return "unsupported";
  return "unknown";
}

export const MIC_ERROR_COPY: Record<MicError, { title: string; body: string }> = {
  denied: {
    title: "Microphone access is blocked",
    body: "Click the lock or camera icon in your browser's address bar, set Microphone to Allow, then reload this page.",
  },
  "no-device": {
    title: "No microphone found",
    body: "Plug in a microphone or headset, check that it is enabled in your system sound settings, then try again.",
  },
  busy: {
    title: "Your microphone is in use",
    body: "Another app or tab may be using it. Close it and try again.",
  },
  unsupported: {
    title: "This browser can't access a microphone",
    body: "Use a current version of Chrome, Edge, Safari or Firefox, over HTTPS or localhost.",
  },
  unknown: {
    title: "Couldn't start the microphone",
    body: "Check your browser permissions and audio device, then try again.",
  },
};

/** Best-effort screen wake lock; resolves to a release function. */
export async function requestWakeLock(): Promise<() => void> {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const lock = await nav.wakeLock?.request("screen");
    return () => void lock?.release().catch(() => undefined);
  } catch {
    return () => undefined;
  }
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}
