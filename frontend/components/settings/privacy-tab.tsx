"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { deleteAccount, exportMyData, patchMe } from "@/lib/api";
import { Field, SaveBar, Segmented, SettingsCard, useDraft, useSave } from "./ui";

const RETENTION = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 0, label: "Never store audio" },
];

function DeleteAccount() {
  const router = useRouter();
  const { logout } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState("");
  const [password, setPassword] = React.useState("");
  const save = useSave();
  const ready = confirm === "DELETE" && password.length > 0;

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (!o) {
      setConfirm("");
      setPassword("");
    }
  }

  async function onDelete(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const ok = await save.run(() => deleteAccount(password), "Account deleted");
    if (ok) {
      try {
        await logout();
      } finally {
        router.replace("/");
      }
    }
  }

  return (
    <SettingsCard tone="danger" title="Delete account" description="Permanently deletes your profile, interviews, reports and credit history. This can't be undone.">
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Delete account
        </Button>
      </div>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <form onSubmit={onDelete} className="grid gap-5">
            <DialogHeader>
              <DialogTitle>Delete your account?</DialogTitle>
              <DialogDescription>
                All your data and any remaining credits are removed immediately. Export your data first if you want a copy.
              </DialogDescription>
            </DialogHeader>
            <Field label="Type DELETE to confirm" htmlFor="del-confirm">
              <Input id="del-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" spellCheck={false} className="font-mono" />
            </Field>
            <Field label="Password" htmlFor="del-pw">
              <Input id="del-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </Field>
            {save.error && (
              <p role="alert" className="text-[13px] text-danger">
                {save.error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" disabled={!ready} loading={save.saving}>
                Delete my account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  );
}

export function PrivacyTab() {
  const { user, setUser } = useAuth();
  const d = useDraft<{ audio_retention: number }>({ audio_retention: user?.preferences.audio_retention ?? 30 });
  const save = useSave();
  const [exporting, setExporting] = React.useState(false);

  async function onSave() {
    const ok = await save.run(async () => setUser(await patchMe({ preferences: { audio_retention: d.value.audio_retention } })), "Privacy settings saved");
    if (ok) d.reset();
  }

  async function onExport() {
    setExporting(true);
    try {
      const data = await exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `mockloop-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Your data was downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed. Try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="Recording retention" description="How long we keep the audio of your interviews. Transcripts and scorecards are kept until you delete them.">
        <Segmented label="Recording retention" value={d.value.audio_retention} onChange={(v) => d.patch({ audio_retention: v })} options={RETENTION} />
        {d.value.audio_retention === 0 && <p className="text-[13px] text-fg-2">Audio is discarded as soon as your report is generated.</p>}
      </SettingsCard>
      <SettingsCard title="Export my data" description="Download your profile, interviews and credit history as a JSON file.">
        <div>
          <Button variant="ghost" onClick={onExport} loading={exporting}>
            <Download aria-hidden />
            Export my data
          </Button>
        </div>
      </SettingsCard>
      <DeleteAccount />
      <SaveBar dirty={d.dirty} saving={save.saving} error={save.error} onSave={onSave} onDiscard={d.reset} />
    </div>
  );
}
