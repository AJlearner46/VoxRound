"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut, Monitor, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { changePassword, getDevices, logoutOthers } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Field, SettingsCard, useSave } from "./ui";

function strength(pw: string): { score: number; label: string } {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return { score: s, label: ["Too short", "Weak", "Okay", "Good", "Strong"][pw.length === 0 ? 0 : Math.max(1, s)] };
}

function describeAgent(ua: string): { name: string; mobile: boolean } {
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return { name: os ? `${browser} on ${os}` : browser, mobile: /Android|iPhone|iPad|Mobile/.test(ua) };
}

function PasswordForm() {
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const save = useSave();
  const st = strength(next);

  const errors = {
    current: current ? null : "Enter your current password.",
    next: next.length < 8 ? "Use at least 8 characters." : next.length > 128 ? "Use at most 128 characters." : next === current ? "Choose a different password." : null,
    confirm: confirm === next ? null : "Passwords don't match.",
  };
  const valid = !errors.current && !errors.next && !errors.confirm;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    const ok = await save.run(() => changePassword(current, next), "Password changed. Other devices were signed out.");
    if (ok) {
      setCurrent("");
      setNext("");
      setConfirm("");
      setTouched(false);
    }
  }

  return (
    <SettingsCard title="Change password" description="Changing your password signs out your other devices.">
      <form onSubmit={submit} className="flex max-w-md flex-col gap-5" noValidate>
        <Field label="Current password" htmlFor="cur">
          <Input id="cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} aria-invalid={touched && !!errors.current} />
          {touched && errors.current && <p className="text-[12px] text-danger">{errors.current}</p>}
        </Field>
        <Field label="New password" htmlFor="new">
          <Input id="new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} aria-invalid={touched && !!errors.next} aria-describedby="pw-strength" />
          <div id="pw-strength" className="flex items-center gap-3">
            <div className="flex flex-1 gap-1" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={cn("h-1 flex-1 rounded-full", next && st.score >= i ? "bg-[linear-gradient(90deg,#8E8E96,#8B5CF6)]" : "bg-white/[0.08]")} />
              ))}
            </div>
            <span className="w-16 text-right text-[12px] text-fg-3">{next ? st.label : ""}</span>
          </div>
          {touched && errors.next && <p className="text-[12px] text-danger">{errors.next}</p>}
        </Field>
        <Field label="Confirm new password" htmlFor="conf">
          <Input id="conf" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={touched && !!errors.confirm} />
          {touched && errors.confirm && <p className="text-[12px] text-danger">{errors.confirm}</p>}
        </Field>
        {save.error && (
          <p role="alert" className="text-[13px] text-danger">
            {save.error}
          </p>
        )}
        <div>
          <Button type="submit" loading={save.saving}>
            Update password
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

function Devices() {
  const router = useRouter();
  const { logout } = useAuth();
  const devices = useAsync(getDevices, []);
  const others = useSave();
  const [leaving, setLeaving] = React.useState(false);
  const items = devices.data?.items ?? [];

  async function signOutOthers() {
    const ok = await others.run(() => logoutOthers(), "Signed out of other devices");
    if (ok) devices.reload();
  }
  async function signOutHere() {
    setLeaving(true);
    try {
      await logout();
    } catch {
      toast.error("Couldn't sign out cleanly. Closing your session locally.");
    }
    router.replace("/login");
  }

  return (
    <SettingsCard title="Active sessions" description="Devices currently signed in to your account.">
      {devices.error && !devices.data ? (
        <p role="alert" className="text-[13px] text-danger">
          Couldn&apos;t load sessions. {devices.error.message}{" "}
          <button type="button" className="underline underline-offset-4" onClick={devices.reload}>
            Retry
          </button>
        </p>
      ) : !devices.data ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((dv) => {
            const a = describeAgent(dv.user_agent);
            const Icon = a.mobile ? Smartphone : Monitor;
            return (
              <li key={dv.family_id} className="flex items-center gap-4 rounded-control border border-border bg-white/[0.02] p-3">
                <Icon className="size-5 shrink-0 text-fg-3" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[14px] text-fg">
                    {a.name}
                    {dv.current && <Badge variant="accent">This device</Badge>}
                  </p>
                  <p className="text-[12px] text-fg-3">
                    <span className="font-mono">{dv.ip}</span> <span aria-hidden>·</span> active {timeAgo(dv.last_active)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={signOutOthers} loading={others.saving} disabled={items.filter((i) => !i.current).length === 0}>
          Log out other devices
        </Button>
        <Button variant="ghost" onClick={signOutHere} loading={leaving}>
          <LogOut aria-hidden />
          Log out
        </Button>
      </div>
      {others.error && (
        <p role="alert" className="text-[13px] text-danger">
          {others.error}
        </p>
      )}
    </SettingsCard>
  );
}

export function SecurityTab() {
  return (
    <div className="flex flex-col gap-6">
      <PasswordForm />
      <Devices />
    </div>
  );
}
