"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export type RadioItem<T extends string | number> = { value: T; label: string; disabled?: boolean };

export type RadioItemProps = {
  role: "radio";
  "aria-checked": boolean;
  "aria-disabled"?: boolean;
  tabIndex: number;
  "data-checked": boolean;
  onClick: () => void;
};

/**
 * WAI-ARIA radio group: one tab stop, arrow keys move + select, Home/End jump.
 * The caller renders each item and spreads `itemProps` on the interactive element.
 */
export function RadioGroup<T extends string | number>({
  label,
  value,
  onChange,
  items,
  className,
  renderItem,
  ...rest
}: {
  label: string;
  value: T | "" | null;
  onChange: (v: T) => void;
  items: RadioItem<T>[];
  className?: string;
  renderItem: (item: RadioItem<T>, state: { checked: boolean; itemProps: RadioItemProps }) => React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "children">) {
  const ref = React.useRef<HTMLDivElement>(null);
  const enabled = items.filter((i) => !i.disabled);
  const tabbable = enabled.some((i) => i.value === value) ? value : enabled[0]?.value;

  function onKeyDown(e: React.KeyboardEvent) {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key) || enabled.length === 0) return;
    const nodes = Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="radio"]:not([aria-disabled="true"])') ?? []);
    const cur = nodes.findIndex((n) => n === document.activeElement || n.contains(document.activeElement));
    if (cur < 0) return;
    e.preventDefault();
    let nextIdx = cur;
    if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = enabled.length - 1;
    else nextIdx = (cur + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + enabled.length) % enabled.length;
    const target = enabled[nextIdx];
    if (!target) return;
    onChange(target.value);
    nodes[nextIdx]?.focus();
  }

  return (
    <div ref={ref} role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={className} {...rest}>
      {items.map((item) => {
        const checked = item.value === value;
        const itemProps: RadioItemProps = {
          role: "radio",
          "aria-checked": checked,
          ...(item.disabled ? { "aria-disabled": true as const } : {}),
          tabIndex: item.value === tabbable ? 0 : -1,
          "data-checked": checked,
          onClick: () => {
            if (!item.disabled) onChange(item.value);
          },
        };
        return <React.Fragment key={String(item.value)}>{renderItem(item, { checked, itemProps })}</React.Fragment>;
      })}
    </div>
  );
}

/** Shared look for segmented controls (level, duration). */
export function Segmented<T extends string | number>({
  label,
  value,
  onChange,
  items,
  className,
  render,
}: {
  label: string;
  value: T | "" | null;
  onChange: (v: T) => void;
  items: RadioItem<T>[];
  className?: string;
  render?: (item: RadioItem<T>) => React.ReactNode;
}) {
  return (
    <RadioGroup
      label={label}
      value={value}
      onChange={onChange}
      items={items}
      className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-control border border-border-strong bg-surface-2 p-1 shadow-inset", className)}
      renderItem={(item, { checked, itemProps }) => (
        <button
          type="button"
          {...itemProps}
          className={cn(
            "inline-flex h-9 min-w-16 items-center justify-center gap-1.5 rounded-[8px] px-4 text-[14px] font-medium transition-colors duration-200",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            checked ? "bg-surface-3 text-fg shadow-[inset_0_1px_0_var(--highlight),0_0_0_1px_var(--border-strong)]" : "text-fg-2 hover:text-fg",
          )}
        >
          {render ? render(item) : item.label}
        </button>
      )}
    />
  );
}
