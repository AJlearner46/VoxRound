"use client";
import * as React from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { patchMe } from "@/lib/api";
import type { Preferences } from "@/lib/types";
import { Field, SaveBar, SettingsCard, ToggleRow, useDraft, useSave } from "./ui";

type Draft = Pick<Preferences, "audio_input" | "audio_output" | "noise_suppression">;
type Devices = { inputs: MediaDeviceInfo[]; outputs: MediaDeviceInfo[] };
const DEFAULT = "default";

export function AudioTab() {
  const { user, setUser } = useAuth();
  const p = user?.preferences ?? {};
  const d = useDraft<Draft>({
    audio_input: p.audio_input ?? DEFAULT,
    audio_output: p.audio_output ?? DEFAULT,
    noise_suppression: p.noise_suppression ?? true,
  });
  const save = useSave();
  const [devices, setDevices] = React.useState<Devices | null>(null);
  const [permError, setPermError] = React.useState<string | null>(null);
  const [testing, setTesting] = React.useState(false);
  const meter = React.useRef<HTMLDivElement>(null);
  const stopRef = React.useRef<(() => void) | null>(null);

  async function listDevices() {
    const all = await navigator.mediaDevices.enumerateDevices();
    setDevices({ inputs: all.filter((x) => x.kind === "audioinput"), outputs: all.filter((x) => x.kind === "audiooutput") });
  }

  async function allow() {
    setPermError(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop()); // permission granted; labels now readable
      await listDevices();
    } catch {
      setPermError("Microphone access was blocked. Allow it in your browser's site settings, then try again.");
    }
  }

  function stopTest() {
    stopRef.current?.();
    stopRef.current = null;
    setTesting(false);
    if (meter.current) meter.current.style.transform = "scaleX(0)";
  }

  async function startTest() {
    setPermError(null);
    try {
      const input = d.value.audio_input;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: input && input !== DEFAULT ? { exact: input } : undefined,
          noiseSuppression: d.value.noise_suppression ?? true,
          echoCancellation: true,
        },
      });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      let raf = 0;
      let smooth = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / buf.length);
        smooth = Math.max(rms * 3.2, smooth * 0.85); // fast attack, slow release
        if (meter.current) meter.current.style.transform = `scaleX(${Math.min(1, smooth)})`;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      stopRef.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
      };
      setTesting(true);
      await listDevices();
    } catch {
      setPermError("Couldn't open that microphone. Check it's connected and that access is allowed.");
    }
  }

  React.useEffect(() => () => stopRef.current?.(), []);

  async function onSave() {
    const ok = await save.run(async () => setUser(await patchMe({ preferences: d.edits })), "Audio settings saved");
    if (ok) d.reset();
  }

  const label = (x: MediaDeviceInfo, i: number) => x.label || `Device ${i + 1}`;
  const canPickOutput = typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="Devices" description="Choose what the interview room uses. Your browser may still ask for permission.">
        {!devices && (
          <div className="flex flex-col items-start gap-2">
            <Button variant="ghost" onClick={allow}>
              <Mic aria-hidden />
              Allow microphone access
            </Button>
            <p className="text-[12px] text-fg-3">We need permission once to list your devices by name. Nothing is recorded.</p>
          </div>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Microphone" htmlFor="mic">
            <Select value={d.value.audio_input} onValueChange={(v) => d.patch({ audio_input: v })} disabled={testing}>
              <SelectTrigger id="mic">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT}>System default</SelectItem>
                {devices?.inputs.filter((x) => x.deviceId && x.deviceId !== DEFAULT).map((x, i) => (
                  <SelectItem key={x.deviceId} value={x.deviceId}>
                    {label(x, i)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Speaker" htmlFor="spk" hint={canPickOutput ? undefined : "Your browser uses the system output; picking one isn't supported here."}>
            <Select value={d.value.audio_output} onValueChange={(v) => d.patch({ audio_output: v })} disabled={!canPickOutput}>
              <SelectTrigger id="spk">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT}>System default</SelectItem>
                {devices?.outputs.filter((x) => x.deviceId && x.deviceId !== DEFAULT).map((x, i) => (
                  <SelectItem key={x.deviceId} value={x.deviceId}>
                    {label(x, i)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <ToggleRow
          title="Noise suppression"
          description="Filters background noise like keyboards and fans. Turn off for studio mics."
          checked={d.value.noise_suppression ?? true}
          onChange={(v) => d.patch({ noise_suppression: v })}
        />
        {permError && (
          <p role="alert" className="text-[13px] text-danger">
            {permError}
          </p>
        )}
      </SettingsCard>

      <SettingsCard title="Mic test" description="Say something. The bar should move well into the middle without hitting the end.">
        <div className="flex flex-col gap-4">
          <div
            className="h-3 overflow-hidden rounded-full bg-white/[0.07]"
            role="progressbar"
            aria-label="Microphone level"
            aria-valuetext={testing ? "Listening" : "Not testing"}
          >
            <div
              ref={meter}
              className="h-full origin-left rounded-full bg-[linear-gradient(90deg,#8E8E96,#8B5CF6)]"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
          <div>
            {testing ? (
              <Button variant="ghost" onClick={stopTest}>
                <Square aria-hidden />
                Stop test
              </Button>
            ) : (
              <Button variant="ghost" onClick={startTest}>
                <Mic aria-hidden />
                Start mic test
              </Button>
            )}
          </div>
        </div>
      </SettingsCard>
      <SaveBar dirty={d.dirty} saving={save.saving} error={save.error} onSave={onSave} onDiscard={d.reset} />
    </div>
  );
}
