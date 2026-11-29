"use client";
import * as React from "react";
import { Plus, X } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";

/** Removable chips + an inline "type and press Enter" adder. */
export function ChipEditor({
  label,
  chips,
  onAdd,
  onRemove,
  placeholder = "Add skill, press Enter",
  suggestions,
  max = 40,
  emptyText = "Nothing yet",
}: {
  label: string;
  chips: string[];
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
  placeholder?: string;
  suggestions?: string[];
  max?: number;
  emptyText?: string;
}) {
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  function commit() {
    const v = draft.replace(/,/g, " ").trim();
    if (v) onAdd(v);
    setDraft("");
  }
  const open = (suggestions ?? []).filter((s) => !chips.some((c) => c.toLowerCase() === s.toLowerCase()));

  return (
    <div className="flex flex-col gap-2.5">
      <ul aria-label={label} className="flex flex-wrap gap-1.5">
        {chips.length === 0 && <li className="py-1 text-[13px] text-fg-3">{emptyText}</li>}
        {chips.map((c) => (
          <li
            key={c}
            className="inline-flex items-center gap-1 rounded-full border border-border-strong bg-white/[0.04] py-0.5 pl-2.5 pr-1 text-[13px] text-fg"
          >
            {c}
            <button
              type="button"
              onClick={() => onRemove(c)}
              aria-label={`Remove ${c}`}
              className={cn("inline-flex size-5 items-center justify-center rounded-full text-fg-3 transition-colors hover:bg-white/10 hover:text-fg", focusRing)}
            >
              <X className="size-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {chips.length < max && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              } else if (e.key === "Backspace" && !draft && chips.length) {
                onRemove(chips[chips.length - 1]);
              }
            }}
            onBlur={commit}
            maxLength={40}
            placeholder={placeholder}
            aria-label={`Add to ${label}`}
            className="h-8 w-52 max-w-full rounded-full border border-dashed border-border-strong bg-transparent px-3 text-[13px] text-fg placeholder:text-fg-3 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          {open.slice(0, 6).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onAdd(s)}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-full border border-border px-2.5 text-[12px] text-fg-2 transition-colors hover:border-border-strong hover:text-fg",
                focusRing,
              )}
            >
              <Plus className="size-3" aria-hidden />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
