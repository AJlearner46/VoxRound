"use client";
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { getOptions, patchMe } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import type { Options, Preferences, Provider } from "@/lib/types";
import { Field, SaveBar, SettingsCard, useDraft, useSave } from "./ui";

type Kind = "llm" | "stt" | "tts";
type Choice = { provider: string; model: string };
type Draft = Partial<Record<`default_${Kind}`, Choice>>;
const KINDS: { kind: Kind; title: string; hint: string }[] = [
  { kind: "llm", title: "Language model", hint: "Writes the interviewer's questions and follow-ups." },
  { kind: "stt", title: "Speech to text", hint: "Transcribes what you say." },
  { kind: "tts", title: "Text to speech", hint: "Gives the interviewer a voice." },
];

function recommended(list: Provider[]): Choice | undefined {
  const p = list.find((x) => x.available && x.best) ?? list.find((x) => x.available);
  return p && { provider: p.id, model: p.models[0] ?? "" };
}

function ProviderBadges({ p }: { p: Provider }) {
  const free = p.local || /free/i.test(p.cost);
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {p.latency_ms !== null && (
        <Badge variant="neutral" mono>
          ~{p.latency_ms}ms
        </Badge>
      )}
      {free ? <Badge variant="success">Free</Badge> : p.cost ? <Badge variant="neutral">{p.cost}</Badge> : null}
      {p.best && <Badge variant="accent">Best quality</Badge>}
      {!p.available && <Badge variant="outline">Unavailable</Badge>}
    </span>
  );
}

function ProviderPicker({
  title,
  hint,
  providers,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  providers: Provider[];
  value: Choice | undefined;
  onChange: (c: Choice) => void;
}) {
  const id = React.useId();
  const current = providers.find((p) => p.id === value?.provider);
  return (
    <div className="flex flex-col gap-3 rounded-control border border-border bg-white/[0.02] p-4">
      <div>
        <h3 className="text-[14px] font-medium text-fg">{title}</h3>
        <p className="text-[12px] text-fg-3">{hint}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Provider" htmlFor={`${id}p`}>
          <Select
            value={value?.provider}
            onValueChange={(pid) => {
              const p = providers.find((x) => x.id === pid);
              if (p) onChange({ provider: p.id, model: p.models[0] ?? "" });
            }}
          >
            <SelectTrigger id={`${id}p`}>
              <SelectValue placeholder="Recommended" />
            </SelectTrigger>
            <SelectContent>
              {providers.map((p) => (
                <SelectItem key={p.id} value={p.id} disabled={!p.available}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Model" htmlFor={`${id}m`}>
          <Select value={value?.model} onValueChange={(m) => value && onChange({ ...value, model: m })} disabled={!current}>
            <SelectTrigger id={`${id}m`}>
              <SelectValue placeholder="Model" />
            </SelectTrigger>
            <SelectContent>
              {(current?.models ?? []).map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      {current && <ProviderBadges p={current} />}
    </div>
  );
}

export function ProvidersTab() {
  const { user, setUser } = useAuth();
  const options = useAsync(getOptions, []);
  const p = user?.preferences ?? {};
  const d = useDraft<Draft>({ default_llm: p.default_llm, default_stt: p.default_stt, default_tts: p.default_tts });
  const save = useSave();

  async function onSave() {
    const ok = await save.run(async () => setUser(await patchMe({ preferences: d.edits as Preferences })), "AI providers saved");
    if (ok) d.reset();
  }

  async function reset(o: Options) {
    const prefs: Preferences = {
      default_llm: recommended(o.providers.llm),
      default_stt: recommended(o.providers.stt),
      default_tts: recommended(o.providers.tts),
    };
    const ok = await save.run(async () => setUser(await patchMe({ preferences: prefs })), "Reset to recommended");
    if (ok) d.reset();
    else toast.error("Couldn't reset providers.");
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard
        title="AI providers"
        description="Advanced. The recommended defaults balance speed and quality, so most people never need to change these."
      >
        {options.data ? (
          <>
            <div className="flex flex-col gap-4">
              {KINDS.map(({ kind, title, hint }) => (
                <ProviderPicker
                  key={kind}
                  title={title}
                  hint={hint}
                  providers={options.data!.providers[kind]}
                  value={d.value[`default_${kind}`]}
                  onChange={(c) => d.patch({ [`default_${kind}`]: c })}
                />
              ))}
            </div>
            <div>
              <Button variant="ghost" size="sm" onClick={() => reset(options.data!)} disabled={save.saving}>
                <RotateCcw aria-hidden />
                Reset to recommended
              </Button>
            </div>
          </>
        ) : options.error ? (
          <p role="alert" className="text-[13px] text-danger">
            Couldn&apos;t load providers. {options.error.message}{" "}
            <button type="button" className="underline underline-offset-4" onClick={options.reload}>
              Retry
            </button>
          </p>
        ) : (
          <div className="flex flex-col gap-4" aria-busy="true">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
        )}
      </SettingsCard>
      <SaveBar dirty={d.dirty} saving={save.saving} error={save.error} onSave={onSave} onDiscard={d.reset} />
    </div>
  );
}
