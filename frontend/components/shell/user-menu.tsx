"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Coins, LogOut, Settings, User as UserIcon } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { cn, focusRing } from "@/lib/utils";

export function initials(name: string, email: string) {
  const src = name.trim() || email.split("@")[0];
  const parts = src.split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function Avatar({ className }: { className?: string }) {
  const { user } = useAuth();
  return (
    <span
      aria-hidden
      className={cn("grid size-8 shrink-0 place-items-center rounded-full border border-border-strong bg-[radial-gradient(circle_at_30%_25%,#2B2340,#111114)] text-[12px] font-medium text-fg", className)}
    >
      {user ? initials(user.name, user.email) : ""}
    </span>
  );
}

export function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className={cn("rounded-full", focusRing)}>
        <Avatar className="size-9" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5 normal-case">
          <span className="truncate text-[13px] font-medium text-fg">{user.name || "Your account"}</span>
          <span className="truncate text-[12px] font-normal text-fg-3">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/app/settings/profile"><UserIcon /> Profile</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/app/settings/preferences"><Settings /> Settings</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/app/credits"><Coins /> Billing</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={async () => { await logout(); router.replace("/login"); }}>
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
