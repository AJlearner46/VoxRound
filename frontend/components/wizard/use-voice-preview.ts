"use client";
import * as React from "react";
import type { Persona } from "@/lib/types";

const FEMALE = /female|samantha|zira|aria|jenny|susan|karen|moira|victoria|hazel|libby|sonia|serena|google uk english female|fiona|tessa/i;
const MALE = /\bmale\b|david|mark|daniel|alex|fred|guy|ryan|george|james|oliver|google uk english male|thomas/i;

/** Kokoro-style ids: first letter = accent (a=US, b=UK), second = gender (f/m). */
function traits(voiceId: string | null) {
  const m = /^([ab])([fm])_/.exec(voiceId ?? "");
  return { lang: m?.[1] === "b" ? "en-GB" : "en-US", gender: (m?.[2] ?? "f") as "f" | "m" };
}

function pickVoice(persona: Persona): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (voices.length === 0) return undefined;
  const { lang, gender } = traits(persona.voice);
  const wanted = gender === "f" ? FEMALE : MALE;
  const unwanted = gender === "f" ? MALE : FEMALE;
  const inLang = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
  return (
    inLang.find((v) => wanted.test(v.name)) ??
    voices.find((v) => wanted.test(v.name) && !unwanted.test(v.name)) ??
    inLang.find((v) => !unwanted.test(v.name)) ??
    inLang[0] ??
    voices[0]
  );
}

const STYLE: Record<Persona["tint"], { rate: number; pitch: number }> = {
  violet: { rate: 1.02, pitch: 0.85 },
  teal: { rate: 1.0, pitch: 1.05 },
  magenta: { rate: 0.94, pitch: 1.0 },
  silver: { rate: 0.97, pitch: 0.8 },
};

/** Preview through the browser's own speech synthesis (the backend has no preview endpoint). */
export function useVoicePreview() {
  const [supported] = React.useState(() => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  const [playing, setPlaying] = React.useState<string | null>(null);

  const stop = React.useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setPlaying(null);
  }, [supported]);

  React.useEffect(
    () => () => {
      if (supported) window.speechSynthesis.cancel();
    },
    [supported],
  );

  const play = React.useCallback(
    (persona: Persona) => {
      if (!supported) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(`Hi, I'm ${persona.name}. Let's begin. Walk me through a project you're proud of.`);
      const voice = pickVoice(persona);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      }
      const s = STYLE[persona.tint] ?? STYLE.violet;
      u.rate = s.rate;
      u.pitch = s.pitch;
      u.onend = () => setPlaying((p) => (p === persona.id ? null : p));
      u.onerror = () => setPlaying((p) => (p === persona.id ? null : p));
      setPlaying(persona.id);
      synth.speak(u);
    },
    [supported],
  );

  return { supported, playing, play, stop };
}
