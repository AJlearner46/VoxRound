"use client";
import * as React from "react";
import { Copy, Link2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { shareSession, unshareSession } from "@/lib/api";

/** Private by default. Creating a link makes a read-only scorecard (no transcript) reachable by anyone who has it. */
export function ShareDialog({
  sessionId,
  token,
  open,
  onOpenChange,
  onChange,
}: {
  sessionId: string;
  token: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (token: string | null) => void;
}) {
  const [busy, setBusy] = React.useState<"create" | "revoke" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const url = token && typeof window !== "undefined" ? `${window.location.origin}/share/${token}` : "";

  async function create() {
    setBusy("create");
    setError(null);
    try {
      const r = await shareSession(sessionId);
      onChange(r.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the link.");
    } finally {
      setBusy(null);
    }
  }
  async function revoke() {
    setBusy("revoke");
    setError(null);
    try {
      await unshareSession(sessionId);
      onChange(null);
      toast.success("Link revoked. It no longer works.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not revoke the link.");
    } finally {
      setBusy(null);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share this report</DialogTitle>
          <DialogDescription>
            {token
              ? "Anyone with this link can view your scorecard. Your transcript and recordings are not included."
              : "This report is private. Create a link to share a read-only scorecard."}
          </DialogDescription>
        </DialogHeader>
        {token ? (
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Input readOnly value={url} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="font-mono text-[13px]" />
              <Button variant="ghost" size="icon" onClick={copy} aria-label="Copy link">
                <Copy />
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-control border border-border bg-white/[0.02] p-3 text-[13px] text-fg-2">
            <Lock className="size-4 shrink-0 text-fg-3" aria-hidden />
            Only you can see this report right now.
          </div>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
        <DialogFooter>
          {token ? (
            <>
              <Button variant="danger" onClick={revoke} loading={busy === "revoke"}>
                Revoke link
              </Button>
              <Button onClick={copy}>
                <Copy aria-hidden />
                Copy link
              </Button>
            </>
          ) : (
            <Button onClick={create} loading={busy === "create"}>
              <Link2 aria-hidden />
              Create private link
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
