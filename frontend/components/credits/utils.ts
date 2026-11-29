import { PACKS } from "@/lib/packs";
import { titleCase } from "@/lib/format";
import type { LedgerItem } from "@/lib/types";

/** Human description for a ledger row, derived from its `reason`. */
export function describeEntry(e: LedgerItem): string {
  if (e.reason === "session_charge") return `Interview (${Math.abs(e.delta)}m)`;
  if (e.reason === "session_refund") return "Refund: session failed on our side";
  if (e.reason === "signup_grant") return "Welcome credits";
  if (e.reason.startsWith("purchase")) {
    const id = e.reason.split(":")[1];
    const pack = PACKS.find((p) => p.id === id);
    return pack ? `${pack.name} pack` : "Credit purchase";
  }
  return titleCase(e.reason);
}

/** Credits spent per day of the current month (day 1 .. today), from ledger charges. */
export function monthlyUsage(items: LedgerItem[], now: number): { daily: number[]; total: number } {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = d.getMonth();
  const daily = Array.from({ length: d.getDate() }, () => 0);
  let total = 0;
  for (const e of items) {
    if (e.delta >= 0 || !e.reason.startsWith("session_charge")) continue;
    const t = new Date(e.created_at * 1000);
    if (t.getFullYear() !== y || t.getMonth() !== m) continue;
    daily[t.getDate() - 1] += -e.delta;
    total += -e.delta;
  }
  return { daily, total };
}
