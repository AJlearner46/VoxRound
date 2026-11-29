"use client";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { patchMe } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/types";
import { titleCase } from "@/lib/format";
import { Field, SaveBar, SettingsCard, useDraft, useSave } from "./ui";

const LEVELS = ["junior", "mid", "senior", "staff"];

export function ProfileTab() {
  const { user, setUser } = useAuth();
  const base = { name: user?.name ?? "", target_role: user?.target_role ?? "", level: user?.level ?? "" };
  const d = useDraft<{ name: string; target_role: string; level: string }>(base);
  const save = useSave();
  if (!user) return null;

  const nameInvalid = d.value.name.trim().length === 0;
  const roles = Object.keys(ROLE_LABEL);
  if (d.value.target_role && !roles.includes(d.value.target_role)) roles.push(d.value.target_role);

  async function onSave() {
    if (nameInvalid) return;
    const ok = await save.run(async () => {
      setUser(await patchMe({ name: d.value.name.trim(), target_role: d.value.target_role, level: d.value.level }));
    }, "Profile saved");
    if (ok) d.reset();
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="Profile" description="How you appear in VoxRound, and what we tailor interviews to.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="name">
            <Input id="name" value={d.value.name} onChange={(e) => d.patch({ name: e.target.value })} aria-invalid={nameInvalid} maxLength={80} autoComplete="name" />
            {nameInvalid && <p className="text-[12px] text-danger">Name can&apos;t be empty.</p>}
          </Field>
          <Field label="Email" htmlFor="email" hint="Your sign-in email can't be changed here.">
            <Input id="email" value={user.email} readOnly disabled />
          </Field>
          <Field label="Target role" htmlFor="role">
            <Select value={d.value.target_role || undefined} onValueChange={(v) => d.patch({ target_role: v })}>
              <SelectTrigger id="role">
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABEL[r] ?? titleCase(r)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Experience level" htmlFor="level">
            <Select value={d.value.level || undefined} onValueChange={(v) => d.patch({ level: v })}>
              <SelectTrigger id="level">
                <SelectValue placeholder="Choose a level" />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map((l) => (
                  <SelectItem key={l} value={l} className="capitalize">
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </SettingsCard>
      <SaveBar dirty={d.dirty && !nameInvalid} saving={save.saving} error={save.error} onSave={onSave} onDiscard={d.reset} />
    </div>
  );
}
