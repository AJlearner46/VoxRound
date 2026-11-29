"use client";
import * as React from "react";
import { ChevronDown, Square, Volume2 } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Options } from "@/lib/types";
import type { ProviderKind, Sel, WizardState } from "@/lib/wizard-state";
import { PersonaOrb } from "./persona-orb";
import { ProviderSelect } from "./provider-select";
import { RadioGroup } from "./radio-group";
import { useVoicePreview } from "./use-voice-preview";

function DifficultyDots({ n }: { n: number }) {
  return (
    <span role="img" aria-label={`Difficulty ${n} of 5`} className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} aria-hidden className={cn("size-1.5 rounded-full", i <= n ? "bg-fg" : "bg-surface-3")} />
      ))}
    </span>
  );
}

export function InterviewerStep({
  options,
  state,
  onPersona,
  onProvider,
}: {
  options: Options;
  state: WizardState;
  onPersona: (id: string) => void;
  onProvider: (kind: ProviderKind, v: Sel) => void;
}) {
  const [advanced, setAdvanced] = React.useState(false);
  const preview = useVoicePreview();
  const advId = React.useId();
  const selected = options.personas.find((p) => p.id === state.persona);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <RadioGroup
          label="Interviewer"
          value={state.persona}
          onChange={onPersona}
          items={options.personas.map((p) => ({ value: p.id, label: `${p.name}, ${p.label}` }))}
          className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2"
          renderItem={(item, { checked, itemProps }) => {
            const p = options.personas.find((x) => x.id === item.value)!;
            return (
              <div
                className={cn(
                  "flex flex-col rounded-card border transition-[background-color,border-color] duration-200",
                  checked ? "border-ring/70 bg-white/[0.05] shadow-[inset_0_1px_0_var(--highlight)]" : "border-border bg-surface/60 hover:border-border-strong",
                )}
              >
                <button type="button" {...itemProps} className={cn("flex items-start gap-4 rounded-card p-4 text-left", focusRing)}>
                  <PersonaOrb tint={p.tint} size={52} state={preview.playing === p.id ? "speaking" : "idle"} />
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="flex flex-col">
                      <span className="text-[15px] font-semibold tracking-[-0.02em] text-fg">{p.name}</span>
                      <span className="text-[13px] text-fg-2">{p.label}</span>
                    </span>
                    <span className="flex flex-wrap gap-1">
                      {p.tags.map((t) => (
                        <Badge key={t} variant="outline">
                          {t}
                        </Badge>
                      ))}
                    </span>
                    <span className="flex items-center gap-2 text-[12px] text-fg-3">
                      Difficulty <DifficultyDots n={p.difficulty} />
                    </span>
                  </span>
                </button>
                <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2">
                  <span className="text-[12px] text-fg-3">Browser preview voice</span>
                  <Button
                    type="button"
                    variant="subtle"
                    size="sm"
                    disabled={!preview.supported}
                    aria-label={preview.playing === p.id ? `Stop ${p.name} preview` : `Preview ${p.name}'s voice`}
                    onClick={() => (preview.playing === p.id ? preview.stop() : preview.play(p))}
                  >
                    {preview.playing === p.id ? <Square aria-hidden /> : <Volume2 aria-hidden />}
                    {preview.playing === p.id ? "Stop" : "Preview voice"}
                  </Button>
                </div>
              </div>
            );
          }}
        />
        <p className="text-[12px] leading-relaxed text-fg-3" role="status">
          {preview.supported
            ? "Previews use your browser's built-in voice, so they only hint at tone and pace. The live interviewer uses the voice you choose under Advanced."
            : "Your browser can't play voice previews. You can still pick an interviewer."}
        </p>
        {selected && <p className="text-[13px] leading-relaxed text-fg-2">{selected.style}</p>}
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={advanced}
          aria-controls={advId}
          onClick={() => setAdvanced((v) => !v)}
          className={cn("flex w-fit items-center gap-2 rounded-control py-1 text-[14px] font-medium text-fg-2 transition-colors hover:text-fg", focusRing)}
        >
          <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-200", advanced && "rotate-180")} />
          Advanced: models and voice
        </button>
        <div
          id={advId}
          role="region"
          aria-label="Model settings"
          className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-soft", advanced ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
          inert={!advanced}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-col gap-3 pb-1 pt-1">
              <p className="text-[13px] text-fg-3">Defaults are chosen for you. Change them only if you know why.</p>
              {(["llm", "stt", "tts"] as const).map((k) => (
                <ProviderSelect key={k} kind={k} providers={options.providers[k]} value={state[k]} onChange={(v) => onProvider(k, v)} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
