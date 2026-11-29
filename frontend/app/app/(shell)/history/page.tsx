"use client";
import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { LayoutGrid, Plus, Rows3, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/primitives/page-header";
import { EmptyState } from "@/components/primitives/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { HistoryCards, HistoryTable } from "@/components/history/history-list";
import { useViewMode } from "@/components/history/use-view";
import { DEFAULT_FILTERS, applyFilters, chartPoints, isFiltered, type Filters } from "@/components/history/utils";
import { deleteSessions, getOptions, listSessions, retryEvaluation } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { cn } from "@/lib/utils";
import { DIMENSIONS, dimensionLabel, roleLabel, typeLabel } from "@/lib/report-utils";
import type { Dimension } from "@/lib/types";

const ProgressChart = dynamic(() => import("@/components/history/progress-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-[220px] w-full rounded-card" />,
});

const POLL_MS = 5000;
const trigger = "h-9 w-auto min-w-[120px] text-[13px]";

function FilterSelect({
  value,
  onChange,
  label,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  options: [string, string][];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={trigger}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ListSkeleton() {
  return (
    <Card className="flex flex-col gap-0 overflow-hidden" aria-busy="true" aria-label="Loading sessions">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-6 border-b border-border px-4 py-4 last:border-b-0">
          <Skeleton className="size-4" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="hidden h-4 w-20 md:block" />
          <Skeleton className="ml-auto h-4 w-24" />
        </div>
      ))}
    </Card>
  );
}

export default function HistoryPage() {
  const { data, error, loading, reload, setData } = useAsync(listSessions, []);
  const options = useAsync(getOptions, []);
  const [now] = React.useState(() => Date.now());
  const [filters, setFilters] = React.useState<Filters>(DEFAULT_FILTERS);
  const [skill, setSkill] = React.useState<"overall" | Dimension>("overall");
  const [view, setView] = useViewMode();
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [retrying, setRetrying] = React.useState<Set<string>>(new Set());

  const personaName = React.useCallback(
    (id: string) => options.data?.personas.find((p) => p.id === id)?.name ?? id,
    [options.data],
  );

  // Light polling while a row is still being scored so its Ready badge appears.
  const evaluating = data?.some((s) => s.status === "evaluating") ?? false;
  React.useEffect(() => {
    if (!evaluating) return;
    const t = window.setInterval(() => {
      if (!document.hidden) reload();
    }, POLL_MS);
    return () => window.clearInterval(t);
  }, [evaluating, reload]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  const all = React.useMemo(() => data ?? [], [data]);
  const rows = React.useMemo(
    () => applyFilters(all, filters, now, (s) => `${roleLabel(s.role)} ${s.level} ${typeLabel(s.interview_type)} ${personaName(s.persona)}`),
    [all, filters, now, personaName],
  );
  const points = React.useMemo(() => chartPoints(all, skill), [all, skill]);
  const roles = [...new Set(all.map((s) => s.role))];
  const types = [...new Set(all.map((s) => s.interview_type))];

  const toggle = (id: string) =>
    setSelected((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSelected((cur) => (rows.length > 0 && rows.every((r) => cur.has(r.id)) ? new Set() : new Set(rows.map((r) => r.id))));

  async function onRetry(id: string) {
    setRetrying((c) => new Set(c).add(id));
    try {
      await retryEvaluation(id);
      setData((d) => d?.map((s) => (s.id === id ? { ...s, status: "evaluating", step: "transcribing" } : s)) ?? d);
      toast.success("Scoring restarted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not restart scoring.");
    } finally {
      setRetrying((c) => {
        const n = new Set(c);
        n.delete(id);
        return n;
      });
    }
  }

  async function onBulkDelete() {
    const ids = [...selected];
    setDeleting(true);
    try {
      await deleteSessions(ids);
      setData((d) => d?.filter((s) => !selected.has(s.id)) ?? d);
      setSelected(new Set());
      setConfirmOpen(false);
      toast.success(`${ids.length} ${ids.length === 1 ? "session" : "sessions"} deleted`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete sessions.");
    } finally {
      setDeleting(false);
    }
  }

  const newBtn = (
    <Button asChild variant="ghost">
      <Link href="/app/new">
        <Plus aria-hidden />
        New interview
      </Link>
    </Button>
  );

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title="History" description="Every interview you've run, with its scorecard." actions={newBtn} />

      {error && !data ? (
        <EmptyState
          title="Couldn't load your history"
          description={error.message}
          action={<Button onClick={reload}>Try again</Button>}
        />
      ) : loading && !data ? (
        <>
          <Skeleton className="h-[320px] w-full rounded-card" />
          <ListSkeleton />
        </>
      ) : all.length === 0 ? (
        <EmptyState
          title="No interviews yet"
          description="Run your first mock interview and your scorecards will collect here."
          action={
            <Button asChild>
              <Link href="/app/new">Start an interview</Link>
            </Button>
          }
        />
      ) : (
        <>
          <Card className="flex flex-col gap-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Progress</h2>
                <p className="text-[13px] text-fg-2">Score over time, out of 100.</p>
              </div>
              <FilterSelect
                label="Skill"
                value={skill}
                onChange={(v) => setSkill(v as "overall" | Dimension)}
                options={[["overall", "Overall"], ...DIMENSIONS.map((d): [string, string] => [d, dimensionLabel(d)])]}
              />
            </div>
            {points.length >= 2 ? (
              <ProgressChart points={points} name={skill === "overall" ? "Overall" : dimensionLabel(skill)} />
            ) : (
              <div className="grid h-[220px] place-items-center rounded-control border border-dashed border-border-strong text-[13px] text-fg-3">
                Finish two scored interviews to see your trend.
              </div>
            )}
          </Card>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
                <Input
                  type="search"
                  aria-label="Search sessions"
                  placeholder="Search role, type, interviewer"
                  value={filters.query}
                  onChange={(e) => set("query", e.target.value)}
                  className="h-9 pl-9 text-[13px]"
                />
              </div>
              <FilterSelect label="Role" value={filters.role} onChange={(v) => set("role", v)} options={[["all", "All roles"], ...roles.map((r): [string, string] => [r, roleLabel(r)])]} />
              <FilterSelect label="Type" value={filters.type} onChange={(v) => set("type", v)} options={[["all", "All types"], ...types.map((t): [string, string] => [t, typeLabel(t)])]} />
              <FilterSelect
                label="Date range"
                value={filters.range}
                onChange={(v) => set("range", v as Filters["range"])}
                options={[["all", "All time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]]}
              />
              <FilterSelect
                label="Score range"
                value={filters.score}
                onChange={(v) => set("score", v as Filters["score"])}
                options={[["all", "Any score"], ["80", "80 and up"], ["60", "60 to 79"], ["0", "Below 60"]]}
              />
              <FilterSelect
                label="Sort"
                value={filters.sort}
                onChange={(v) => set("sort", v as Filters["sort"])}
                options={[["date_desc", "Newest first"], ["date_asc", "Oldest first"], ["score_desc", "Highest score"], ["score_asc", "Lowest score"]]}
              />
              <div className="ml-auto inline-flex rounded-control border border-border bg-surface p-0.5" role="group" aria-label="View">
                {([["table", Rows3, "Table view"], ["cards", LayoutGrid, "Card view"]] as const).map(([m, Icon, label]) => (
                  <Button
                    key={m}
                    variant="subtle"
                    size="icon-sm"
                    aria-label={label}
                    aria-pressed={view === m}
                    onClick={() => setView(m)}
                    className={cn("size-7", view === m && "bg-surface-3 text-fg")}
                  >
                    <Icon />
                  </Button>
                ))}
              </div>
            </div>

            {selected.size > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-control border border-ring/30 bg-accent/[0.12] px-4 py-2" role="status">
                <span className="text-[13px] text-fg">
                  <span className="font-mono tnum">{selected.size}</span> selected
                </span>
                <div className="flex gap-2">
                  <Button variant="subtle" size="sm" onClick={() => setSelected(new Set())}>
                    Clear
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                    <Trash2 aria-hidden />
                    Delete
                  </Button>
                </div>
              </div>
            )}

            {rows.length === 0 ? (
              <EmptyState
                title="No sessions match these filters"
                description={isFiltered(filters) ? "Try widening the date range or clearing a filter." : undefined}
                action={
                  <Button variant="ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
                    Clear filters
                  </Button>
                }
              />
            ) : view === "table" ? (
              <HistoryTable items={rows} selected={selected} onToggle={toggle} onToggleAll={toggleAll} onRetry={onRetry} retrying={retrying} personaName={personaName} />
            ) : (
              <HistoryCards items={rows} selected={selected} onToggle={toggle} onRetry={onRetry} retrying={retrying} personaName={personaName} />
            )}
          </div>
        </>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Delete {selected.size} {selected.size === 1 ? "session" : "sessions"}?
            </DialogTitle>
            <DialogDescription>Reports and transcripts are removed permanently. Credits already used are not refunded.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={onBulkDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
