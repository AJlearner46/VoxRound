"use client";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Label } from "@/components/ui/input";
import type { Provider } from "@/lib/types";
import type { ProviderKind, Sel } from "@/lib/wizard-state";

export function ProviderBadges({ p, withTooltip = false }: { p: Provider; withTooltip?: boolean }) {
  const latency =
    p.latency_ms != null ? (
      <Badge mono variant="outline" title="Typical time to first response">
        ~{p.latency_ms}ms
      </Badge>
    ) : null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {latency &&
        (withTooltip ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {latency}
              </span>
            </TooltipTrigger>
            <TooltipContent>Typical latency. Varies with load.</TooltipContent>
          </Tooltip>
        ) : (
          latency
        ))}
      <Badge variant={p.cost === "Free" ? "success" : "neutral"}>{p.cost}</Badge>
      {p.best && <Badge variant="accent">Best quality</Badge>}
      {p.local && <Badge variant="outline">Local</Badge>}
    </span>
  );
}

const KIND_LABEL: Record<ProviderKind, { title: string; model: string }> = {
  llm: { title: "Language model", model: "Model" },
  stt: { title: "Speech-to-text", model: "Model" },
  tts: { title: "Text-to-speech", model: "Voice" },
};

export function ProviderSelect({
  kind,
  providers,
  value,
  onChange,
}: {
  kind: ProviderKind;
  providers: Provider[];
  value: Sel;
  onChange: (v: Sel) => void;
}) {
  const id = React.useId();
  const current = providers.find((p) => p.id === value.provider);
  const copy = KIND_LABEL[kind];

  return (
    <div className="flex flex-col gap-2.5 rounded-card border border-border bg-surface/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[13px] font-medium text-fg">{copy.title}</h4>
        {current && <ProviderBadges p={current} withTooltip />}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-p`}>Provider</Label>
          <Select
            value={value.provider}
            onValueChange={(pid) => {
              const p = providers.find((x) => x.id === pid);
              if (p) onChange({ provider: p.id, model: p.models.includes(value.model) ? value.model : (p.models[0] ?? "") });
            }}
          >
            <SelectTrigger id={`${id}-p`} aria-label={`${copy.title} provider`}>
              <SelectValue>{current?.label ?? "Choose"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {providers.map((p) => (
                <SelectItem key={p.id} value={p.id} disabled={!p.available} className="py-2.5">
                  <span className="flex flex-col items-start gap-1">
                    <span>{p.label}</span>
                    {p.available ? (
                      <ProviderBadges p={p} />
                    ) : (
                      <span className="text-[12px] text-fg-3">Not configured</span>
                    )}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-m`}>{copy.model}</Label>
          <Select value={value.model} onValueChange={(m) => onChange({ ...value, model: m })} disabled={!current}>
            <SelectTrigger id={`${id}-m`} aria-label={`${copy.title} ${copy.model.toLowerCase()}`}>
              <SelectValue>{value.model || "Choose"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(current?.models ?? []).map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
