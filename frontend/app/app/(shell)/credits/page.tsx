"use client";
import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Info } from "lucide-react";
import { PageHeader } from "@/components/primitives/page-header";
import { GlassCard } from "@/components/primitives/glass-card";
import { MonoNumber } from "@/components/primitives/mono-number";
import { Sparkline } from "@/components/primitives/sparkline";
import { EmptyState } from "@/components/primitives/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PackGrid } from "@/components/credits/packs";
import { CheckoutDialog } from "@/components/credits/checkout-dialog";
import { LEDGER_PAGE, UsageLedger } from "@/components/credits/ledger";
import { monthlyUsage } from "@/components/credits/utils";
import { getLedger } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { useCredits } from "@/lib/credits";
import { CREDIT_RULE, type Pack } from "@/lib/packs";
import { cn } from "@/lib/utils";

export default function CreditsPage() {
  const { balance, isLow } = useCredits();
  const ledger = useAsync(() => getLedger(LEDGER_PAGE, 0), []);
  const [now] = React.useState(() => Date.now());
  const [pack, setPack] = React.useState<Pack | null>(null);

  const usage = ledger.data ? monthlyUsage(ledger.data.items, now) : null;
  // Cumulative spend reads as a rising line even on sparse months.
  const cumulative = usage ? usage.daily.reduce<number[]>((acc, v) => [...acc, (acc[acc.length - 1] ?? 0) + v], []) : [];

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title="Credits" description="Your balance, credit packs and a record of every minute used." />

      <GlassCard
        radius="panel"
        padding="lg"
        glow={!isLow}
        className={cn("flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between", isLow && "border-warning/40")}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[13px] font-medium text-fg-2">
            Balance
            {isLow && (
              <Badge variant="warning">
                <AlertTriangle aria-hidden />
                Low balance
              </Badge>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <MonoNumber
              value={balance}
              countUp
              className={cn("text-[64px] font-medium leading-none tracking-[-0.05em]", isLow ? "text-warning" : "text-fg")}
            />
            <span className="text-[14px] text-fg-3">credits</span>
          </div>
          <p className="text-[14px] text-fg-2">
            = <MonoNumber value={balance} className="text-fg" /> interview minutes
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <span className="text-[12px] text-fg-3">Used this month</span>
          {usage ? (
            <div className="flex items-center gap-4">
              {cumulative.length >= 2 && usage.total > 0 && <Sparkline data={cumulative} width={140} height={40} />}
              <MonoNumber value={usage.total} className="text-[24px] font-medium leading-none tracking-[-0.03em] text-fg" suffix=" cr" suffixClassName="text-[13px] text-fg-3" />
            </div>
          ) : (
            <span className="font-mono text-fg-3">--</span>
          )}
          {isLow && (
            <Button asChild variant="ghost" size="sm" className="mt-1">
              <Link href="#packs">Top up</Link>
            </Button>
          )}
        </div>
      </GlassCard>

      <p className="-mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-fg-2">
        <Info className="mt-0.5 size-4 shrink-0 text-fg-3" aria-hidden />
        {CREDIT_RULE}
      </p>

      <div id="packs" className="scroll-mt-24">
        <PackGrid onBuy={setPack} />
      </div>

      <Tabs defaultValue="usage">
        <TabsList>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>
        <TabsContent value="usage">
          <UsageLedger first={ledger.data?.items ?? null} loading={ledger.loading} error={ledger.error} onRetry={ledger.reload} />
        </TabsContent>
        <TabsContent value="invoices">
          <EmptyState title="No invoices yet" description="Invoices for credit purchases will appear here once checkout opens." />
        </TabsContent>
      </Tabs>

      <CheckoutDialog pack={pack} onOpenChange={(o) => !o && setPack(null)} />
    </div>
  );
}
