"use client";
import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { cn, focusRing } from "@/lib/utils";

/** Accessible toggle (role=switch). */
export function Switch({
  checked,
  onCheckedChange,
  disabled,
  id,
  "aria-label": ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors duration-200 ease-soft disabled:cursor-not-allowed disabled:opacity-45",
        checked ? "border-ring/50 bg-accent" : "border-border-strong bg-surface-3",
        focusRing,
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow transition-transform duration-200 ease-soft",
          checked ? "translate-x-[20px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
}

export function SettingsCard({
  title,
  description,
  children,
  tone,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: "danger";
}) {
  return (
    <Card className={cn("flex flex-col gap-6 p-6", tone === "danger" && "border-danger/30")}>
      <div className="flex flex-col gap-1">
        <h2 className={cn("text-[16px] font-semibold tracking-[-0.02em]", tone === "danger" && "text-danger")}>{title}</h2>
        {description && <p className="text-[13px] leading-relaxed text-fg-2">{description}</p>}
      </div>
      {children}
    </Card>
  );
}

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-[12px] text-fg-3">{hint}</p>}
    </div>
  );
}

/** A row: text on the left, a control on the right. */
export function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const id = React.useId();
  return (
    <div className="flex items-center justify-between gap-6">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-[14px] font-medium text-fg">
          {title}
        </label>
        {description && <p className="text-[13px] text-fg-2">{description}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

/**
 * Draft over a server value: `value` = base + local edits. No syncing effects; saving clears the edits
 * and the new server value flows in through `base`.
 */
export function useDraft<T extends object>(base: T) {
  const [edits, setEdits] = React.useState<Partial<T>>({});
  const value = { ...base, ...edits } as T;
  const changed = (Object.keys(edits) as (keyof T)[]).filter((k) => JSON.stringify(edits[k]) !== JSON.stringify(base[k]));
  return {
    value,
    edits,
    dirty: changed.length > 0,
    patch: (p: Partial<T>) => setEdits((e) => ({ ...e, ...p })),
    reset: () => setEdits({}),
  };
}

/** Save wrapper: tracks `saving` and an inline error, toasts on success. */
export function useSave() {
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const run = React.useCallback(async (fn: () => Promise<unknown>, success = "Saved"): Promise<boolean> => {
    setSaving(true);
    setError(null);
    try {
      await fn();
      toast.success(success);
      return true;
    } catch (e) {
      const m = e instanceof Error ? e.message : "Something went wrong. Try again.";
      setError(m);
      toast.error(m);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);
  return { saving, error, run, clearError: () => setError(null) };
}

/** Sticky save bar: shows an unsaved-changes state, inline error, and disables while saving. */
export function SaveBar({
  dirty,
  saving,
  error,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  error: string | null;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-strong bg-elevated/90 px-4 py-3 shadow-pop backdrop-blur-xl">
      <div className="min-h-5 text-[13px]" role="status" aria-live="polite">
        {error ? (
          <span role="alert" className="text-danger">
            {error}
          </span>
        ) : dirty ? (
          <span className="inline-flex items-center gap-2 text-fg">
            <span aria-hidden className="size-1.5 rounded-full bg-warning" />
            Unsaved changes
          </span>
        ) : (
          <span className="text-fg-3">All changes saved</span>
        )}
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={onDiscard} disabled={!dirty || saving}>
          Discard
        </Button>
        <Button size="sm" onClick={onSave} disabled={!dirty} loading={saving}>
          Save changes
        </Button>
      </div>
    </div>
  );
}

/** Segmented single-choice control (radiogroup). */
export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-control border border-border bg-surface p-1 shadow-inset">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 rounded-[7px] px-3 text-[13px] font-medium transition-colors duration-200",
            value === o.value ? "bg-surface-3 text-fg shadow-[inset_0_1px_0_var(--highlight)]" : "text-fg-3 hover:text-fg-2",
            focusRing,
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
