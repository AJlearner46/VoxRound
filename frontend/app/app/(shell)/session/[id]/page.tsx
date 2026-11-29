"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer, RotateCcw, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import "@/components/report/print.css";
import { PageHeader } from "@/components/primitives/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ReportView } from "@/components/report/report-view";
import { ProcessingView, StatusNotice } from "@/components/report/processing-view";
import { ShareDialog } from "@/components/report/share-dialog";
import { ReportError, ReportNotFound, ReportSkeleton } from "@/components/report/states";
import { ApiError, deleteSession, getOptions, getSession, retryEvaluation } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { fmtDateTime } from "@/lib/format";
import { isActive, roleLabel } from "@/lib/report-utils";

const POLL_MS = 2000;

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const session = useAsync(() => getSession(id), [id]);
  const options = useAsync(getOptions, []);
  const { data, error, reload, setData } = session;

  const [retrying, setRetrying] = React.useState(false);
  const [retryError, setRetryError] = React.useState<string | null>(null);
  const [shareOpen, setShareOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [printing, setPrinting] = React.useState(false);

  // Poll while the session is moving; pause while the tab is hidden, catch up when it returns.
  const polling = data ? isActive(data.status) : false;
  React.useEffect(() => {
    if (!polling) return;
    const tick = () => {
      if (!document.hidden) reload();
    };
    const t = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [polling, reload]);

  React.useEffect(() => {
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, []);

  async function onRetry() {
    setRetrying(true);
    setRetryError(null);
    try {
      await retryEvaluation(id);
      setData((d) => (d ? { ...d, status: "evaluating", step: "transcribing" } : d));
      reload();
    } catch (e) {
      setRetryError(e instanceof Error ? e.message : "Could not restart scoring.");
    } finally {
      setRetrying(false);
    }
  }

  function exportPdf() {
    setPrinting(true); // expands every question, then print once the DOM settled
    window.setTimeout(() => window.print(), 450);
  }

  async function onDelete() {
    setDeleting(true);
    try {
      await deleteSession(id);
      toast.success("Session deleted");
      router.push("/app/history");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete the session.");
      setDeleting(false);
    }
  }

  if (!data) {
    if (error instanceof ApiError && error.status === 404) return <ReportNotFound />;
    if (error) return <ReportError message={error.message} onRetry={reload} />;
    return <ReportSkeleton />;
  }

  const cfg = data.config;
  const personaName = options.data?.personas.find((p) => p.id === cfg.persona)?.name;

  if (isActive(data.status) && data.status === "evaluating") return <ProcessingView step={data.step} />;
  if (data.status !== "completed" || !data.report) {
    const s = data.status;
    if (s === "eval_failed" || s === "failed" || s === "empty" || s === "live" || s === "created") {
      return <StatusNotice status={s} sessionId={id} retrying={retrying} error={retryError} onRetry={onRetry} />;
    }
    return <ProcessingView step={data.step} />;
  }

  return (
    <div className="report-print-root flex w-full flex-col gap-6">
      <div className="hidden print:block">
        <p className="font-mono text-[12px] text-fg-3">VoxRound interview report</p>
      </div>
      <Link href="/app/history" className="no-print inline-flex w-fit items-center gap-1.5 text-[13px] text-fg-3 transition-colors hover:text-fg">
        <ArrowLeft className="size-3.5" aria-hidden />
        History
      </Link>
      <PageHeader
        title={`${roleLabel(cfg.role)} interview`}
        description={fmtDateTime(data.created_at)}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={exportPdf}>
              <Printer aria-hidden />
              Export PDF
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShareOpen(true)}>
              <Share2 aria-hidden />
              {data.shared ? "Shared" : "Share link"}
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/app/new?from=${id}`}>
                <RotateCcw aria-hidden />
                Retry same setup
              </Link>
            </Button>
            <Button variant="subtle" size="icon-sm" aria-label="Delete session" onClick={() => setDeleteOpen(true)}>
              <Trash2 />
            </Button>
          </div>
        }
      />
      <ReportView
        report={data.report}
        config={cfg}
        minutesUsed={data.minutes_used}
        createdAt={data.created_at}
        transcript={data.transcript}
        personaName={personaName}
        expandAll={printing}
      />

      <ShareDialog
        sessionId={id}
        token={data.shared ? data.share_token : null}
        open={shareOpen}
        onOpenChange={setShareOpen}
        onChange={(token) => setData((d) => (d ? { ...d, shared: token !== null, share_token: token } : d))}
      />
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this session?</DialogTitle>
            <DialogDescription>The report, transcript and any share link are removed permanently. Credits already used are not refunded.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={onDelete}>
              Delete session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
