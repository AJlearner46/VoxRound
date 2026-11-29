"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import "@/components/report/print.css";
import { Button } from "@/components/ui/button";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { GrainOverlay } from "@/components/primitives/grain-overlay";
import { ReportView } from "@/components/report/report-view";
import { PanelMessage, ReportSkeleton } from "@/components/report/states";
import { getSharedReport } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { fmtDate } from "@/lib/format";
import { roleLabel, titleCaseId } from "@/lib/report-utils";

export default function SharedReportPage() {
  const { token } = useParams<{ token: string }>();
  const { data, error, reload } = useAsync(() => getSharedReport(token), [token]);
  const notFound = error?.message.includes("doesn't exist");

  return (
    <div className="min-h-screen bg-bg">
      <GrainOverlay />
      <header className="no-print sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="text-[15px] font-semibold tracking-[-0.03em] text-fg">
            VoxRound
          </Link>
          <Button asChild size="sm">
            <Link href="/signup">Practice your own interview</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {!data && error && (
          <PanelMessage
            title={notFound ? "This link doesn't work" : "Couldn't load this report"}
            body={notFound ? "It may have been revoked by its owner, or it never existed." : error.message}
          >
            {notFound ? (
              <Button asChild>
                <Link href="/signup">Practice your own interview</Link>
              </Button>
            ) : (
              <Button onClick={reload}>Try again</Button>
            )}
          </PanelMessage>
        )}
        {!data && !error && <ReportSkeleton />}
        {data && data.report && (
          <div className="report-print-root flex flex-col gap-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-3">Shared scorecard, {fmtDate(data.created_at)}</span>
                <SilverHeading as="h1" size="title">
                  {roleLabel(data.config.role)} interview
                </SilverHeading>
              </div>
              <Button variant="ghost" size="sm" className="no-print w-fit" onClick={() => window.print()}>
                <Printer aria-hidden />
                Save as PDF
              </Button>
            </div>
            <ReportView
              report={data.report}
              config={data.config}
              minutesUsed={data.minutes_used}
              createdAt={data.created_at}
              personaName={titleCaseId(data.config.persona)}
              readOnly
              expandAll
            />
          </div>
        )}
        {data && !data.report && <PanelMessage title="Report unavailable" body="The report for this link isn't ready." />}
      </main>
    </div>
  );
}
