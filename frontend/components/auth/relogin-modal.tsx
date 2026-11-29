"use client";
import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { Field, FormError } from "./form-bits";
import { PasswordField } from "./password-field";

/** Shown when the session can no longer be refreshed. The page underneath is kept, so no work is lost. */
export function ReloginModal() {
  const { expired, user, login, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [pw, setPw] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !pw) return;
    setBusy(true);
    setError("");
    try {
      await login(user.email, pw);
      setPw("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={expired}>
      <DialogContent
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        className="[&>button]:hidden"
      >
        <DialogHeader>
          <span className="mb-2 grid size-10 place-items-center rounded-full border border-border-strong bg-surface-2">
            <LockKeyhole className="size-4 text-fg-2" />
          </span>
          <DialogTitle>Session expired</DialogTitle>
          <DialogDescription>
            For your security you have been signed out. Log back in as <span className="text-fg">{user?.email}</span> and
            pick up right where you left off.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <FormError message={error} />
          <Field id="relogin-pw" label="Password">
            <PasswordField id="relogin-pw" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button
              type="button" variant="ghost"
              onClick={async () => { await logout(); router.replace(`/login?next=${encodeURIComponent(pathname)}`); }}
            >
              Log out
            </Button>
            <Button type="submit" loading={busy} disabled={!pw}>Log in</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
