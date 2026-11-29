"use client";
import * as React from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Coins } from "lucide-react";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { listSessions } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCredits } from "@/lib/credits";
import { LOW_CREDITS } from "@/lib/config";
import { timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import { useLocalStorage } from "@/lib/use-local-storage";
import { ROLE_LABEL } from "@/lib/types";
import { cn, focusRing } from "@/lib/utils";

/** Notifications are derived, not stored: finished reports (last 7 days) and a low-credits notice. */
export function Notifications() {
  const { user } = useAuth();
  const { balance, isLow } = useCredits();
  const prefs = user?.preferences ?? {};
  const { data, reload } = useAsync(listSessions, []);
  const [seen, setSeen] = useLocalStorage<number>(`ml_notif_seen_${user?.id ?? ""}`, 0);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const t = setInterval(reload, 60_000);
    return () => clearInterval(t);
  }, [reload]);

  const [mountedAt] = React.useState(() => Date.now() / 1000);
  const week = mountedAt - 7 * 86400;
  const reports = prefs.notify_report_ready === false ? [] : (data ?? []).filter((s) => s.status === "completed" && s.created_at > week).slice(0, 5);
  const showLow = isLow && prefs.notify_low_credits !== false;
  const unread = reports.filter((s) => s.created_at > seen).length + (showLow && seen === 0 ? 1 : 0);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) reload();
    else setSeen(Date.now() / 1000);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className={cn("relative grid size-9 place-items-center rounded-full border border-border-strong bg-surface/80 text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg", focusRing)}
      >
        <Bell className="size-4" />
        {unread > 0 && <span aria-hidden className="absolute right-2 top-2 size-1.5 rounded-full bg-orb-violet shadow-[0_0_8px_var(--accent-glow)]" />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem]">
        <div className="border-b border-border px-4 py-3 text-[13px] font-medium text-fg">Notifications</div>
        {reports.length === 0 && !showLow ? (
          <div className="px-4 py-10 text-center text-[13px] text-fg-3">You are all caught up.</div>
        ) : (
          <ul className="max-h-80 overflow-y-auto p-1.5">
            {showLow && (
              <li>
                <PopoverClose asChild>
                  <Link href="/app/credits" className="flex gap-3 rounded-[10px] px-3 py-2.5 transition-colors hover:bg-white/[0.04]">
                    <Coins className="mt-0.5 size-4 shrink-0 text-warning" />
                    <span className="text-[13px] leading-snug text-fg-2"><span className="block text-fg">Credits running low</span>
                      <span className="font-mono tnum">{balance}</span> left, under {LOW_CREDITS}. Top up before your next session.</span>
                  </Link>
                </PopoverClose>
              </li>
            )}
            {reports.map((s) => (
              <li key={s.id}>
                <PopoverClose asChild>
                  <Link href={`/app/session/${s.id}`} className="flex gap-3 rounded-[10px] px-3 py-2.5 transition-colors hover:bg-white/[0.04]">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-fg-3" />
                    <span className="min-w-0 flex-1 text-[13px] leading-snug text-fg-2">
                      <span className="block text-fg">Report ready</span>
                      <span className="capitalize">{s.level}</span> {ROLE_LABEL[s.role] ?? s.role}
                      {s.overall_100 != null && <> · <span className="font-mono tnum text-fg">{s.overall_100}</span>/100</>}
                    </span>
                    <span className="shrink-0 text-[12px] text-fg-3">{timeAgo(s.created_at)}</span>
                  </Link>
                </PopoverClose>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-border p-2">
          <Button asChild variant="subtle" size="sm" className="w-full"><Link href="/app/settings/notifications">Notification settings</Link></Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
