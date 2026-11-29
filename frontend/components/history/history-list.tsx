"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonoNumber } from "@/components/primitives/mono-number";
import { cn, focusRing } from "@/lib/utils";
import { fmtDate, timeAgo } from "@/lib/format";
import { roleLabel, typeLabel } from "@/lib/report-utils";
import type { SessionSummary } from "@/lib/types";
import { StatusBadge } from "./status-badge";
import { scoreOf } from "./utils";

type Common = {
  items: SessionSummary[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onRetry: (id: string) => void;
  retrying: Set<string>;
  personaName: (id: string) => string;
};

const checkbox = "size-4 cursor-pointer rounded border-border-strong accent-[#8B5CF6]";

function ScoreCell({ s }: { s: SessionSummary }) {
  const v = scoreOf(s);
  if (v === null) return <span className="font-mono text-fg-3">--</span>;
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden>
        <span className="block h-full rounded-full bg-[linear-gradient(90deg,#8E8E96,#8B5CF6)]" style={{ width: `${v}%` }} />
      </span>
      <MonoNumber value={v} className="w-7 text-right text-[14px] text-fg" />
    </span>
  );
}

function StatusCell({ s, onRetry, busy }: { s: SessionSummary; onRetry: (id: string) => void; busy: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <StatusBadge status={s.status} />
      {s.status === "eval_failed" && (
        <Button
          variant="ghost"
          size="sm"
          loading={busy}
          onClick={(e) => {
            e.stopPropagation();
            onRetry(s.id);
          }}
          className="h-7 px-2.5 text-[12px]"
        >
          <RotateCcw aria-hidden />
          Retry
        </Button>
      )}
    </span>
  );
}

const duration = (s: SessionSummary) => (s.minutes_used !== null && s.minutes_used !== undefined ? s.minutes_used : s.minutes);

export function HistoryTable({ items, selected, onToggle, onRetry, retrying, personaName, onToggleAll }: Common & { onToggleAll: () => void }) {
  const router = useRouter();
  const allSelected = items.length > 0 && items.every((i) => selected.has(i.id));
  const some = !allSelected && items.some((i) => selected.has(i.id));
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-border text-[12px] font-medium uppercase tracking-[0.06em] text-fg-3">
              <th className="w-10 py-3 pl-4">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  className={checkbox}
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = some;
                  }}
                  onChange={onToggleAll}
                />
              </th>
              {["Date", "Role", "Type", "Interviewer", "Duration", "Score", "Status"].map((h) => (
                <th key={h} scope="col" className="px-3 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr
                key={s.id}
                onClick={() => router.push(`/app/session/${s.id}`)}
                className={cn(
                  "cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-white/[0.03]",
                  selected.has(s.id) && "bg-accent/[0.08]",
                )}
              >
                <td className="py-3 pl-4" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${roleLabel(s.role)} interview from ${fmtDate(s.created_at)}`}
                    className={checkbox}
                    checked={selected.has(s.id)}
                    onChange={() => onToggle(s.id)}
                  />
                </td>
                <td className="px-3 py-3">
                  <Link
                    href={`/app/session/${s.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className={cn("rounded-[4px] text-fg", focusRing)}
                    title={fmtDate(s.created_at)}
                  >
                    {timeAgo(s.created_at)}
                  </Link>
                  <div className="text-[12px] text-fg-3">{fmtDate(s.created_at)}</div>
                </td>
                <td className="px-3 py-3 text-fg">
                  {roleLabel(s.role)}
                  <div className="text-[12px] capitalize text-fg-3">{s.level}</div>
                </td>
                <td className="px-3 py-3 text-fg-2">{typeLabel(s.interview_type)}</td>
                <td className="px-3 py-3 text-fg-2">{personaName(s.persona)}</td>
                <td className="px-3 py-3 font-mono tnum text-fg-2">{duration(s)}m</td>
                <td className="px-3 py-3">
                  <ScoreCell s={s} />
                </td>
                <td className="px-3 py-3 pr-4">
                  <StatusCell s={s} onRetry={onRetry} busy={retrying.has(s.id)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function HistoryCards({ items, selected, onToggle, onRetry, retrying, personaName }: Common) {
  const router = useRouter();
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((s) => (
        <li key={s.id}>
          <Card
            interactive
            onClick={() => router.push(`/app/session/${s.id}`)}
            className={cn("flex h-full cursor-pointer flex-col gap-4 p-5", selected.has(s.id) && "border-ring/50")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/app/session/${s.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className={cn("block truncate rounded-[4px] text-[15px] font-medium text-fg", focusRing)}
                >
                  {roleLabel(s.role)} <span className="font-normal capitalize text-fg-2">{s.level}</span>
                </Link>
                <p className="text-[12px] text-fg-3">
                  {typeLabel(s.interview_type)} with {personaName(s.persona)}
                </p>
              </div>
              <input
                type="checkbox"
                aria-label={`Select ${roleLabel(s.role)} interview from ${fmtDate(s.created_at)}`}
                className={checkbox}
                checked={selected.has(s.id)}
                onClick={(e) => e.stopPropagation()}
                onChange={() => onToggle(s.id)}
              />
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <ScoreCell s={s} />
                <span className="text-[12px] text-fg-3">
                  {fmtDate(s.created_at)} <span aria-hidden>·</span> <span className="font-mono tnum">{duration(s)}m</span>
                </span>
              </div>
              <StatusCell s={s} onRetry={onRetry} busy={retrying.has(s.id)} />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
