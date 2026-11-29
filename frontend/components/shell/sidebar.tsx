"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/lib/auth";
import { useCredits } from "@/lib/credits";
import { cn, focusRing } from "@/lib/utils";
import { Logo } from "@/components/auth/auth-layout";
import { Avatar } from "./user-menu";
import { NAV, isActive } from "./nav";

type Props = { collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void; mobile?: boolean };

/** 248px, collapsing to a 64px icon rail. `New interview` is always the first thing. */
export function Sidebar({ collapsed = false, onToggle, onNavigate, mobile }: Props) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isLow } = useCredits();
  const c = collapsed && !mobile;

  const wrap = (label: string, node: React.ReactElement) =>
    c ? (
      <Tooltip>
        <TooltipTrigger asChild>{node}</TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    ) : node;

  return (
    <nav aria-label="Primary" className="flex h-full flex-col gap-6 bg-elevated px-3 py-4">
      <div className={cn("flex h-9 items-center", c ? "justify-center" : "justify-between px-2")}>
        {c ? (
          <Link href="/" aria-label="VoxRound home" className={cn("rounded-md", focusRing)}>
            <span aria-hidden className="block size-3.5 rounded-full bg-[radial-gradient(circle_at_30%_30%,#C4B5FD,#6B4C8C_70%)] shadow-[0_0_14px_var(--accent-glow)]" />
          </Link>
        ) : (
          <Logo />
        )}
      </div>

      {wrap("New interview", c ? (
        <Button asChild size="icon" className="mx-auto" aria-label="New interview" onClick={onNavigate}>
          <Link href="/app/new"><Plus /></Link>
        </Button>
      ) : (
        <Button asChild className="w-full justify-start" onClick={onNavigate}>
          <Link href="/app/new"><Plus /> New interview</Link>
        </Button>
      ))}

      <ul className="flex flex-col gap-1">
        {NAV.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              {wrap(item.label,
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={c ? item.label : undefined}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex h-9 items-center gap-3 rounded-control text-[14px] font-medium transition-colors duration-200",
                    c ? "justify-center" : "px-3",
                    active ? "bg-white/[0.06] text-fg" : "text-fg-2 hover:bg-white/[0.04] hover:text-fg",
                    focusRing,
                  )}
                >
                  {active && <span aria-hidden className="absolute -left-3 top-2 h-5 w-[3px] rounded-r-full bg-ring shadow-[0_0_10px_var(--accent-glow)]" />}
                  <Icon className="size-4 shrink-0" />
                  {!c && item.label}
                  {item.label === "Credits" && isLow && <span aria-label="low balance" className={cn("size-1.5 rounded-full bg-warning", c ? "absolute right-2 top-2" : "ml-auto")} />}
                </Link>,
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-col gap-2">
        {wrap("Docs & help",
          <Link
            href="/docs" target="_blank" aria-label={c ? "Docs and help" : undefined}
            className={cn("flex h-9 items-center gap-3 rounded-control text-[14px] text-fg-3 transition-colors hover:bg-white/[0.04] hover:text-fg", c ? "justify-center" : "px-3", focusRing)}
          >
            <BookOpen className="size-4" /> {!c && "Docs & help"}
          </Link>,
        )}
        {!mobile && onToggle && wrap(collapsed ? "Expand sidebar" : "Collapse sidebar",
          <button
            type="button" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}
            className={cn("flex h-9 items-center gap-3 rounded-control text-[14px] text-fg-3 transition-colors hover:bg-white/[0.04] hover:text-fg", c ? "justify-center" : "px-3", focusRing)}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" /> Collapse</>}
          </button>,
        )}
        <div className="h-px bg-border" />
        {wrap(user?.name || user?.email || "Account",
          <Link
            href="/app/settings/profile" onClick={onNavigate}
            className={cn("flex items-center gap-3 rounded-control p-2 transition-colors hover:bg-white/[0.04]", c && "justify-center", focusRing)}
          >
            <Avatar />
            {!c && (
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-fg">{user?.name || "Your account"}</span>
                <span className="block truncate text-[12px] text-fg-3">{user?.email}</span>
              </span>
            )}
          </Link>,
        )}
      </div>
    </nav>
  );
}
