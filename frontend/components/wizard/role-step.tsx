"use client";
import * as React from "react";
import {
  BarChart3, Brain, Cloud, Compass, Layers, LayoutDashboard, Search, Server, Sparkles, type LucideIcon,
} from "lucide-react";
import { cn, focusRing } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { MonoNumber } from "@/components/primitives/mono-number";
import { ROLE_LABEL, TYPE_LABEL, type InterviewType, type Level, type Options } from "@/lib/types";
import { titleCase } from "@/lib/format";
import { RadioGroup, Segmented } from "./radio-group";

const ROLE_META: Record<string, { icon: LucideIcon; blurb: string }> = {
  backend: { icon: Server, blurb: "APIs, data stores, reliability" },
  frontend: { icon: LayoutDashboard, blurb: "UI, performance, browsers" },
  fullstack: { icon: Layers, blurb: "End to end product delivery" },
  data: { icon: BarChart3, blurb: "Statistics, modelling, analysis" },
  ml: { icon: Brain, blurb: "Training, evaluation, MLOps" },
  ai: { icon: Sparkles, blurb: "LLM apps, retrieval, agents" },
  devops: { icon: Cloud, blurb: "Infra, CI/CD, incident response" },
  pm: { icon: Compass, blurb: "Strategy, prioritisation, execution" },
};

const TYPE_BLURB: Record<InterviewType, string> = {
  mixed: "Resume, technical and behavioral",
  technical: "Concepts, debugging, design",
  system_design: "Architecture, scale, trade-offs",
  behavioral: "Stories, ownership, teamwork",
};

const LEVEL_LABEL: Record<Level, string> = { junior: "Junior", mid: "Mid", senior: "Senior", staff: "Staff" };

export const roleLabel = (r: string) => ROLE_LABEL[r] ?? titleCase(r);

export function Field({ label, hint, children, id }: { label: string; hint?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={id} className="text-[14px] font-medium text-fg">
          {label}
        </h3>
        {hint && <span className="text-[12px] text-fg-3">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function RoleStep({
  options,
  role,
  level,
  type,
  minutes,
  onChange,
  showError,
}: {
  options: Options;
  role: string;
  level: Level | "";
  type: InterviewType | "";
  minutes: number;
  onChange: (patch: { role?: string; level?: Level; type?: InterviewType; minutes?: number }) => void;
  showError: boolean;
}) {
  const [q, setQ] = React.useState("");
  const needle = q.trim().toLowerCase();
  const roles = options.roles.filter((r) => !needle || roleLabel(r).toLowerCase().includes(needle) || r.includes(needle));

  return (
    <div className="flex flex-col gap-8">
      <Field label="Which role are you interviewing for?" hint={showError && !role ? <span className="text-danger">Required</span> : undefined}>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search roles"
            aria-label="Search roles"
            className="pl-9"
          />
        </div>
        {roles.length === 0 ? (
          <p className="rounded-card border border-dashed border-border-strong px-4 py-6 text-center text-[14px] text-fg-2" role="status">
            No roles match "{q}". Try "backend" or "ml".
          </p>
        ) : (
          <RadioGroup
            label="Role"
            value={role}
            onChange={(v) => onChange({ role: v })}
            items={roles.map((r) => ({ value: r, label: roleLabel(r) }))}
            className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-4"
            renderItem={(item, { checked, itemProps }) => {
              const meta = ROLE_META[item.value] ?? { icon: Server, blurb: "" };
              const Icon = meta.icon;
              return (
                <button
                  type="button"
                  {...itemProps}
                  className={cn(
                    "flex flex-col items-start gap-3 rounded-card border p-4 text-left transition-[background-color,border-color] duration-200",
                    focusRing,
                    checked
                      ? "border-ring/70 bg-white/[0.05] shadow-[inset_0_1px_0_var(--highlight)]"
                      : "border-border bg-surface/60 hover:border-border-strong hover:bg-surface-2/70",
                  )}
                >
                  <Icon aria-hidden className={cn("size-5", checked ? "text-fg" : "text-fg-3")} />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-medium text-fg">{item.label}</span>
                    <span className="text-[12px] leading-snug text-fg-3">{meta.blurb}</span>
                  </span>
                </button>
              );
            }}
          />
        )}
      </Field>

      <div className="grid gap-8 sm:grid-cols-2">
        <Field label="Level">
          <Segmented
            label="Level"
            value={level}
            onChange={(v) => onChange({ level: v })}
            items={options.levels.map((l) => ({ value: l, label: LEVEL_LABEL[l] ?? titleCase(l) }))}
          />
        </Field>
        <Field label="Duration" hint="1 credit per minute">
          <Segmented
            label="Duration in minutes"
            value={minutes}
            onChange={(v) => onChange({ minutes: v })}
            items={options.minutes.map((m) => ({ value: m, label: `${m} min` }))}
            render={(item) => <MonoNumber value={item.value} suffix=" min" suffixClassName="font-sans" />}
          />
        </Field>
      </div>

      <Field label="Interview type">
        <RadioGroup
          label="Interview type"
          value={type}
          onChange={(v) => onChange({ type: v })}
          items={options.types.map((t) => ({ value: t, label: TYPE_LABEL[t] ?? titleCase(t) }))}
          className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2"
          renderItem={(item, { checked, itemProps }) => (
            <button
              type="button"
              {...itemProps}
              className={cn(
                "flex items-center justify-between gap-3 rounded-card border px-4 py-3 text-left transition-[background-color,border-color] duration-200",
                focusRing,
                checked
                  ? "border-ring/70 bg-white/[0.05] shadow-[inset_0_1px_0_var(--highlight)]"
                  : "border-border bg-surface/60 hover:border-border-strong hover:bg-surface-2/70",
              )}
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-[14px] font-medium text-fg">{item.label}</span>
                <span className="text-[12px] text-fg-3">{TYPE_BLURB[item.value]}</span>
              </span>
              <span
                aria-hidden
                className={cn("size-4 shrink-0 rounded-full border", checked ? "border-ring bg-ring shadow-[inset_0_0_0_3px_var(--surface)]" : "border-border-strong")}
              />
            </button>
          )}
        />
      </Field>
    </div>
  );
}
