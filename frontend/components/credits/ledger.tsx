"use client";
import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/empty-state";
import { cn } from "@/lib/utils";
import { fmtDateTime } from "@/lib/format";
import { getLedger } from "@/lib/api";
import type { LedgerItem } from "@/lib/types";
import { describeEntry } from "./utils";

export const LEDGER_PAGE = 50;

export function UsageLedger({
  first,
  loading,
  error,
  onRetry,
}: {
  first: LedgerItem[] | null;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  const [extra, setExtra] = React.useState<LedgerItem[]>([]);
  const [lastBatch, setLastBatch] = React.useState<number | null>(null);
  const [more, setMore] = React.useState(false);
  const [moreError, setMoreError] = React.useState<string | null>(null);

  const items = [...(first ?? []), ...extra];
  const batch = lastBatch ?? first?.length ?? 0;
  const hasMore = first !== null && batch >= LEDGER_PAGE;

  async function loadMore() {
    setMore(true);
    setMoreError(null);
    try {
      const r = await getLedger(LEDGER_PAGE, items.length);
      setExtra((e) => [...e, ...r.items]);
      setLastBatch(r.items.length);
    } catch (e) {
      setMoreError(e instanceof Error ? e.message : "Could not load more.");
    } finally {
      setMore(false);
    }
  }

  if (error && !first) {
    return <EmptyState title="Couldn't load your usage" description={error.message} action={<Button onClick={onRetry}>Try again</Button>} />;
  }
  if (loading && !first) {
    return (
      <Card className="flex flex-col gap-4 p-5" aria-busy="true" aria-label="Loading usage">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </Card>
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="No activity yet"
        description="Credits you earn or spend will be listed here."
        action={
          <Button asChild>
            <Link href="/app/new">Start an interview</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-border text-[12px] font-medium uppercase tracking-[0.06em] text-fg-3">
                <th scope="col" className="px-5 py-3 font-medium">Date</th>
                <th scope="col" className="px-3 py-3 font-medium">Description</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Credits</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Balance</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-b-0">
                  <td className="whitespace-nowrap px-5 py-3 text-fg-2">{fmtDateTime(e.created_at)}</td>
                  <td className="px-3 py-3 text-fg">
                    {e.session_id ? (
                      <Link href={`/app/session/${e.session_id}`} className="underline decoration-border-strong underline-offset-4 hover:decoration-fg">
                        {describeEntry(e)}
                      </Link>
                    ) : (
                      describeEntry(e)
                    )}
                  </td>
                  <td className={cn("px-3 py-3 text-right font-mono tnum", e.delta > 0 ? "text-success/90" : "text-fg-2")}>
                    {e.delta > 0 ? "+" : e.delta < 0 ? "−" : ""}
                    {Math.abs(e.delta)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tnum text-fg">{e.balance_after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {moreError && (
        <p role="alert" className="text-[13px] text-danger">
          {moreError}
        </p>
      )}
      {hasMore && (
        <Button variant="ghost" className="self-center" onClick={loadMore} loading={more}>
          Load more
        </Button>
      )}
    </div>
  );
}
