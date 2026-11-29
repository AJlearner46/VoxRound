"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Coins, History, LayoutDashboard, LogOut, Plus, Settings } from "lucide-react";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { listSessions } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { ROLE_LABEL, type SessionSummary } from "@/lib/types";
import { SETTINGS_TABS } from "./nav";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const { logout } = useAuth();
  const [recent, setRecent] = React.useState<SessionSummary[]>([]);

  React.useEffect(() => {
    if (!open) return;
    let live = true;
    listSessions().then((r) => live && setRecent(r.slice(0, 5))).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [open]);

  const go = (href: string) => () => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search pages, settings and reports…" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem onSelect={go("/app/new")} value="new interview start practice"><Plus /> New interview</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Go to">
          <CommandItem onSelect={go("/app")} value="dashboard home"><LayoutDashboard /> Dashboard</CommandItem>
          <CommandItem onSelect={go("/app/history")} value="history sessions reports"><History /> History</CommandItem>
          <CommandItem onSelect={go("/app/credits")} value="credits billing buy usage"><Coins /> Credits &amp; billing</CommandItem>
          <CommandItem onSelect={go("/docs")} value="docs help documentation"><BookOpen /> Docs</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Settings">
          {SETTINGS_TABS.map(([id, label]) => (
            <CommandItem key={id} onSelect={go(`/app/settings/${id}`)} value={`settings ${label}`}><Settings /> {label}</CommandItem>
          ))}
        </CommandGroup>
        {recent.length > 0 && (
          <CommandGroup heading="Recent reports">
            {recent.map((s) => (
              <CommandItem key={s.id} onSelect={go(`/app/session/${s.id}`)} value={`report ${s.role} ${s.level} ${fmtDate(s.created_at)}`}>
                <History />
                <span className="capitalize">{s.level}</span>&nbsp;{ROLE_LABEL[s.role] ?? s.role}
                <span className="ml-auto font-mono text-[12px] text-fg-3">{s.overall_100 ?? "—"} · {fmtDate(s.created_at)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading="Account">
          <CommandItem onSelect={async () => { onOpenChange(false); await logout(); router.replace("/login"); }} value="log out sign out"><LogOut /> Log out</CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
