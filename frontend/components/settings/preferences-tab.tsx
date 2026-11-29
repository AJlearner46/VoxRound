"use client";
import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { getOptions, patchMe } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import type { Preferences } from "@/lib/types";
import { Field, SaveBar, SettingsCard, ToggleRow, useDraft, useSave } from "./ui";

const LANGUAGES: [string, string][] = [
  ["en-US", "English (US)"],
  ["en-GB", "English (UK)"],
  ["en-IN", "English (India)"],
  ["en-AU", "English (Australia)"],
];

type Draft = Pick<Preferences, "default_persona" | "default_minutes" | "captions" | "language">;

export function PreferencesTab() {
  const { user, setUser } = useAuth();
  const options = useAsync(getOptions, []);
  const p = user?.preferences ?? {};
  const d = useDraft<Draft>({
    default_persona: p.default_persona,
    default_minutes: p.default_minutes,
    captions: p.captions ?? true,
    language: p.language ?? "en-US",
  });
  const save = useSave();

  async function onSave() {
    const ok = await save.run(async () => {
      setUser(await patchMe({ preferences: d.edits }));
    }, "Preferences saved");
    if (ok) d.reset();
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="Interview defaults" description="Pre-selected when you start a new interview. You can still change them each time.">
        {options.data ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Default interviewer" htmlFor="persona">
              <Select value={d.value.default_persona} onValueChange={(v) => d.patch({ default_persona: v })}>
                <SelectTrigger id="persona">
                  <SelectValue placeholder="No default" />
                </SelectTrigger>
                <SelectContent>
                  {options.data.personas.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.name} ({x.label})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Default duration" htmlFor="minutes">
              <Select value={d.value.default_minutes ? String(d.value.default_minutes) : undefined} onValueChange={(v) => d.patch({ default_minutes: Number(v) })}>
                <SelectTrigger id="minutes">
                  <SelectValue placeholder="No default" />
                </SelectTrigger>
                <SelectContent>
                  {options.data.minutes.map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {m} minutes
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        ) : options.error ? (
          <p role="alert" className="text-[13px] text-danger">
            Couldn&apos;t load interviewers. {options.error.message}{" "}
            <button type="button" className="underline underline-offset-4" onClick={options.reload}>
              Retry
            </button>
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2" aria-busy="true">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        )}
        <ToggleRow title="Live captions" description="Show the last two lines of the conversation in the interview room." checked={d.value.captions ?? true} onChange={(v) => d.patch({ captions: v })} />
        <Field label="Language and accent" htmlFor="lang" hint="Used for speech recognition.">
          <Select value={d.value.language} onValueChange={(v) => d.patch({ language: v })}>
            <SelectTrigger id="lang" className="sm:max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </SettingsCard>

      <SettingsCard title="Appearance">
        <div className="flex items-center justify-between gap-6">
          <div>
            <p className="text-[14px] font-medium text-fg">Theme</p>
            <p className="text-[13px] text-fg-2">VoxRound is dark for now. A light theme is on the way.</p>
          </div>
          <div role="radiogroup" aria-label="Theme" className="inline-flex gap-1 rounded-control border border-border bg-surface p-1">
            <button type="button" role="radio" aria-checked="true" className="h-8 rounded-[7px] bg-surface-3 px-3 text-[13px] font-medium text-fg">
              Dark
            </button>
            <button type="button" role="radio" aria-checked="false" disabled className="h-8 cursor-not-allowed rounded-[7px] px-3 text-[13px] font-medium text-fg-3 opacity-60">
              Light (soon)
            </button>
          </div>
        </div>
      </SettingsCard>
      <SaveBar dirty={d.dirty} saving={save.saving} error={save.error} onSave={onSave} onDiscard={d.reset} />
    </div>
  );
}
