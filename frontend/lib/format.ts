const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;

/** "3 hours ago" / "yesterday" from a unix-seconds timestamp. */
export function timeAgo(unixSeconds: number): string {
  const diff = unixSeconds - Date.now() / 1000;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400], ["hour", 3600], ["minute", 60],
  ];
  for (const [u, s] of units) if (abs >= s) return rtf!.format(Math.round(diff / s), u);
  return "just now";
}

export const fmtDate = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });

export const fmtDateTime = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** 725 → "12:05" */
export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const titleCase = (s: string) => s.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
