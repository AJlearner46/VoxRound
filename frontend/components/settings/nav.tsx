"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Bell, Cpu, Lock, Mic, ShieldCheck, SlidersHorizontal, User } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";
import { SETTINGS_TABS } from "./tabs";

const ICONS = { profile: User, preferences: SlidersHorizontal, audio: Mic, providers: Cpu, security: Lock, privacy: ShieldCheck, notifications: Bell } as const;

/** Left tab nav on desktop, horizontally scrolling pills on mobile. */
export function SettingsNav() {
  const { tab } = useParams<{ tab?: string }>();
  return (
    <nav aria-label="Settings" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:w-56 lg:shrink-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-1 lg:sticky lg:top-24 lg:flex-col">
        {SETTINGS_TABS.map((t) => {
          const Icon = ICONS[t.id];
          const active = tab === t.id;
          return (
            <li key={t.id} className="shrink-0">
              <Link
                href={`/app/settings/${t.id}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-2.5 whitespace-nowrap rounded-control px-3 text-[14px] font-medium transition-colors duration-200",
                  active ? "bg-surface-3 text-fg shadow-[inset_0_1px_0_var(--highlight)]" : "text-fg-2 hover:bg-white/[0.04] hover:text-fg",
                  focusRing,
                )}
              >
                <Icon className="size-4 shrink-0 text-fg-3" aria-hidden />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
