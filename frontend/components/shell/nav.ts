import { Coins, History, LayoutDashboard, Settings, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

export const NAV: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/app/history", label: "History", icon: History },
  { href: "/app/credits", label: "Credits", icon: Coins },
  { href: "/app/settings/profile", label: "Settings", icon: Settings },
];

export const SETTINGS_TABS = [
  ["profile", "Profile"], ["preferences", "Preferences"], ["audio", "Audio"], ["providers", "AI providers"],
  ["security", "Security"], ["data", "Data & privacy"], ["notifications", "Notifications"],
] as const;

export function isActive(pathname: string, item: NavItem) {
  const base = item.href.startsWith("/app/settings") ? "/app/settings" : item.href;
  return item.exact ? pathname === base : pathname === base || pathname.startsWith(`${base}/`);
}

/** Breadcrumb trail for the top bar. */
export function crumbs(pathname: string): string[] {
  const parts = pathname.replace(/^\/app\/?/, "").split("/").filter(Boolean);
  if (parts.length === 0) return ["Dashboard"];
  const [a, b] = parts;
  if (a === "new") return ["New interview"];
  if (a === "history") return ["History"];
  if (a === "credits") return ["Credits"];
  if (a === "session") return ["History", "Report"];
  if (a === "settings") {
    const tab = SETTINGS_TABS.find(([id]) => id === b);
    return ["Settings", ...(tab ? [tab[1]] : [])];
  }
  return [a.charAt(0).toUpperCase() + a.slice(1)];
}
