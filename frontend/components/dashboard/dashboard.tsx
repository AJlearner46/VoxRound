"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, History, Mic, Play, RefreshCw, Sparkles, Target, Timer, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/empty-state";
import { GlassCard } from "@/components/primitives/glass-card";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { MonoNumber } from "@/components/primitives/mono-number";
import { PageHeader } from "@/components/primitives/page-header";
import { Sparkline } from "@/components/primitives/sparkline";
import { StatCard } from "@/components/primitives/stat-card";
import { getStats, listSessions } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { ROLE_LABEL, TYPE_LABEL, type SessionStatus, type SessionSummary, type Stats } from "@/lib/types";
import { useAsync } from "@/lib/use-async";
import { cn, focusRing } from "@/lib/utils";

const STATUS: Record<SessionStatus, { label: string; variant: "success" | "warning" | "info" | "danger" | "neutral" }> = {
  completed: { label: "Ready", variant: "success" },
  evaluating: { label: "Processing", variant: "warning" },
  created: { label: "Not started", variant: "info" },
  live: { label: "In progress", variant: "info" },
  failed: { label: "Failed", variant: "danger" },
  eval_failed: { label: "Needs retry", variant: "danger" },
  empty: { label: "No answers", variant: "neutral" },
};

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Dashboard() {
  const { user } = useAuth();
  const stats = useAsync(getStats, []);
  const sessions = useAsync(listSessions, []);
  const failed = stats.error || sessions.error;
  const s = stats.data;
  const recent = sessions.data?.slice(0, 5) ?? [];
  const pending = sessions.data?.find((x) => x.status === "created" || x.status === "live");
  const first = user?.name?.split(" ")[0];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Dashboard"
        title={`${greeting()}${first ? `, ${first}` : ""}`}
        description="Your readiness, what is improving, and what to practice next."
        actions={<Button asChild variant="ghost"><Link href="/app/history"><History /> History</Link></Button>}
      />

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/25 bg-danger/10 px-4 py-3 text-[14px] text-danger">
          Couldn&apos;t load your latest numbers. {(failed as Error).message}
          <Button size="sm" variant="ghost" onClick={() => { stats.reload(); sessions.reload(); }}><RefreshCw /> Retry</Button>
        </div>
      )}

      <Readiness stats={s} loading={stats.loading && !s} />

      <section aria-label="Key stats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Interviews done" value={s?.interviews ?? 0} icon={<Mic />} loading={stats.loading && !s} countUp />
        <StatCard label="Practice time" value={s?.minutes ?? 0} suffix=" min" icon={<Timer />} loading={stats.loading && !s} countUp />
        <StatCard label="Average score" value={s?.avg_score ?? "—"} suffix={s?.avg_score != null ? "/100" : undefined} icon={<Target />} loading={stats.loading && !s} />
        <StatCard
          label="Most improved"
          value={s?.most_improved?.label ?? "—"}
          delta={s?.most_improved?.delta}
          deltaSuffix=" pts"
          hint={s?.most_improved ? "since your first report" : "needs 2+ reports"}
          icon={<TrendingUp />}
          loading={stats.loading && !s}
          className="[&_span.font-mono]:text-[22px] [&_span.font-mono]:leading-[1.15]"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <NextUp stats={s} pending={pending} loading={(stats.loading && !s) || (sessions.loading && !sessions.data)} hasSessions={!!sessions.data?.length} />
        <RecentSessions rows={recent} loading={sessions.loading && !sessions.data} />
      </div>
    </div>
  );
}

function Readiness({ stats, loading }: { stats: Stats | null; loading: boolean }) {
  const trend = stats?.trend ?? [];
  const delta = trend.length >= 2 ? trend[trend.length - 1] - trend[trend.length - 2] : null;
  return (
    <div className="relative">
      <GlowBackdrop size={520} intensity={0.55} className="left-[18%] top-1/2" />
      <GlassCard glow padding="lg" radius="panel" className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-4">
          <span className="text-[13px] font-medium uppercase tracking-[0.08em] text-fg-3">Readiness score</span>
          {loading ? (
            <Skeleton className="h-16 w-48" />
          ) : stats?.readiness != null ? (
            <div className="flex items-baseline gap-3">
              <MonoNumber value={stats.readiness} countUp className="text-silver text-[72px] font-medium leading-none tracking-[-0.06em]" />
              <span className="font-mono text-[18px] text-fg-3">/100</span>
              {delta !== null && delta !== 0 && (
                <Badge variant={delta > 0 ? "success" : "warning"} mono>{delta > 0 ? "+" : ""}{delta} vs last</Badge>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[72px] font-medium leading-none tracking-[-0.06em] text-fg-3">--</span>
              <span className="max-w-sm text-[14px] text-fg-2">No score yet. Finish your first interview and your readiness shows up here, weighted toward your most recent sessions.</span>
            </div>
          )}
        </div>
        {trend.length >= 2 && !loading && (
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Sparkline data={trend} width={260} height={64} />
            <span className="text-[12px] text-fg-3">Last <span className="font-mono">{trend.length}</span> scored sessions</span>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

function NextUp({ stats, pending, loading, hasSessions }: {
  stats: Stats | null; pending?: SessionSummary; loading: boolean; hasSessions: boolean;
}) {
  if (loading) {
    return (
      <Card className="flex flex-col gap-4 p-6" aria-busy="true">
        <Skeleton className="h-3 w-40" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-10 w-40" />
      </Card>
    );
  }
  if (pending) {
    return (
      <Card className="flex flex-col gap-4 p-6">
        <span className="flex items-center gap-2 text-[13px] font-medium text-fg-3"><Play className="size-3.5" /> Continue where you left off</span>
        <h2 className="text-[20px] font-semibold tracking-[-0.025em]">
          <span className="capitalize">{pending.level}</span> {ROLE_LABEL[pending.role] ?? pending.role} · {TYPE_LABEL[pending.interview_type]}
        </h2>
        <p className="text-[14px] text-fg-2">
          {pending.status === "live" ? "This interview is still marked live. Rejoin the room." : "You set this interview up but never started it."}{" "}
          Booked for <span className="font-mono">{pending.minutes}</span> minutes.
        </p>
        <div><Button asChild variant="ghost"><Link href={`/app/room/${pending.id}`}>Enter room <ArrowRight /></Link></Button></div>
      </Card>
    );
  }
  const rec = stats?.recommended;
  if (rec) {
    const q = new URLSearchParams({ role: rec.role ?? "", level: rec.level ?? "", type: rec.interview_type, minutes: String(rec.minutes), focus: rec.dimension });
    return (
      <Card className="flex flex-col gap-4 p-6">
        <span className="flex items-center gap-2 text-[13px] font-medium text-fg-3"><Sparkles className="size-3.5" /> Recommended next</span>
        <h2 className="text-[20px] font-semibold tracking-[-0.025em]">A {rec.minutes}-minute {rec.label.toLowerCase()} drill</h2>
        <p className="text-[14px] leading-relaxed text-fg-2">{rec.reason}</p>
        <div><Button asChild variant="ghost"><Link href={`/app/new?${q}`}>Start the drill <ArrowRight /></Link></Button></div>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col gap-4 p-6">
      <span className="flex items-center gap-2 text-[13px] font-medium text-fg-3"><Sparkles className="size-3.5" /> {hasSessions ? "Keep going" : "Start here"}</span>
      <h2 className="text-[20px] font-semibold tracking-[-0.025em]">{hasSessions ? "Finish a scored interview to unlock recommendations" : "Run your first mock interview"}</h2>
      <p className="text-[14px] leading-relaxed text-fg-2">
        Pick a role, add your resume, and talk to the interviewer. After the call you get a scorecard, speaking analytics and stronger answers, and this panel starts suggesting what to drill next.
      </p>
      <div><Button asChild variant="ghost"><Link href="/app/new">Set up an interview <ArrowRight /></Link></Button></div>
    </Card>
  );
}

function RecentSessions({ rows, loading }: { rows: SessionSummary[]; loading: boolean }) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between px-6 pt-5">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Recent sessions</h2>
        <Link href="/app/history" className={cn("rounded-md text-[13px] text-fg-3 transition-colors hover:text-fg", focusRing)}>View all</Link>
      </div>
      {loading ? (
        <ul className="flex flex-col gap-1 p-4" aria-busy="true">
          {[0, 1, 2].map((i) => <li key={i}><Skeleton className="h-14 w-full" /></li>)}
        </ul>
      ) : rows.length === 0 ? (
        <div className="p-4">
          <EmptyState title="No sessions yet" description="Your interviews and reports will appear here." action={<Button asChild><Link href="/app/new"><Mic /> Start interview</Link></Button>} />
        </div>
      ) : (
        <ul className="flex flex-col p-2">
          {rows.map((r) => {
            const st = STATUS[r.status];
            const href = r.status === "created" ? `/app/room/${r.id}` : `/app/session/${r.id}`;
            return (
              <li key={r.id}>
                <Link href={href} className={cn("flex items-center gap-4 rounded-control px-4 py-3 transition-colors hover:bg-white/[0.04]", focusRing)}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-fg"><span className="capitalize">{r.level}</span> {ROLE_LABEL[r.role] ?? r.role}</p>
                    <p className="truncate text-[12px] text-fg-3">{TYPE_LABEL[r.interview_type]} · {timeAgo(r.created_at)}</p>
                  </div>
                  {r.overall_100 != null ? (
                    <span className="font-mono text-[15px] tnum text-fg">{r.overall_100}<span className="text-fg-3">/100</span></span>
                  ) : (
                    <Badge variant={st.variant} dot>{st.label}</Badge>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
