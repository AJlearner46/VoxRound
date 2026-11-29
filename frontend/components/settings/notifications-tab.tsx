"use client";
import * as React from "react";
import { useAuth } from "@/lib/auth";
import { patchMe } from "@/lib/api";
import type { Preferences } from "@/lib/types";
import { SaveBar, SettingsCard, ToggleRow, useDraft, useSave } from "./ui";

type Draft = Pick<Preferences, "notify_report_ready" | "notify_low_credits">;

export function NotificationsTab() {
  const { user, setUser } = useAuth();
  const p = user?.preferences ?? {};
  const d = useDraft<Draft>({ notify_report_ready: p.notify_report_ready ?? true, notify_low_credits: p.notify_low_credits ?? true });
  const save = useSave();

  async function onSave() {
    const ok = await save.run(async () => setUser(await patchMe({ preferences: d.edits })), "Notification settings saved");
    if (ok) d.reset();
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="Notifications" description="Shown in the app's notification menu.">
        <ToggleRow
          title="Report ready"
          description="Tell me when a scorecard finishes processing."
          checked={d.value.notify_report_ready ?? true}
          onChange={(v) => d.patch({ notify_report_ready: v })}
        />
        <div className="border-t border-border" />
        <ToggleRow
          title="Low credits"
          description="Warn me when my balance drops below 10 credits."
          checked={d.value.notify_low_credits ?? true}
          onChange={(v) => d.patch({ notify_low_credits: v })}
        />
      </SettingsCard>
      <SaveBar dirty={d.dirty} saving={save.saving} error={save.error} onSave={onSave} onDiscard={d.reset} />
    </div>
  );
}
