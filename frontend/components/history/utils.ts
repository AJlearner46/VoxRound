import type { Dimension, SessionSummary } from "@/lib/types";
import { overall100 } from "@/lib/report-utils";

export type SortKey = "date_desc" | "date_asc" | "score_desc" | "score_asc";
export type Filters = {
  query: string;
  role: string; // "all" | role id
  type: string; // "all" | type id
  range: "all" | "7" | "30" | "90";
  score: "all" | "80" | "60" | "0"; // 80+, 60-79, <60
  sort: SortKey;
};

export const DEFAULT_FILTERS: Filters = { query: "", role: "all", type: "all", range: "all", score: "all", sort: "date_desc" };

export const scoreOf = (s: SessionSummary): number | null => overall100(s);

export const isFiltered = (f: Filters) =>
  f.query.trim() !== "" || f.role !== "all" || f.type !== "all" || f.range !== "all" || f.score !== "all";

export function applyFilters(items: SessionSummary[], f: Filters, now: number, label: (s: SessionSummary) => string): SessionSummary[] {
  const q = f.query.trim().toLowerCase();
  const cutoff = f.range === "all" ? 0 : now / 1000 - Number(f.range) * 86400;
  const out = items.filter((s) => {
    if (f.role !== "all" && s.role !== f.role) return false;
    if (f.type !== "all" && s.interview_type !== f.type) return false;
    if (cutoff && s.created_at < cutoff) return false;
    if (f.score !== "all") {
      const sc = scoreOf(s);
      if (sc === null) return false;
      if (f.score === "80" && sc < 80) return false;
      if (f.score === "60" && (sc < 60 || sc >= 80)) return false;
      if (f.score === "0" && sc >= 60) return false;
    }
    if (q && !label(s).toLowerCase().includes(q)) return false;
    return true;
  });
  const cmpScore = (a: SessionSummary, b: SessionSummary) => (scoreOf(a) ?? -1) - (scoreOf(b) ?? -1);
  out.sort((a, b) => {
    switch (f.sort) {
      case "date_asc": return a.created_at - b.created_at;
      case "score_desc": return cmpScore(b, a);
      case "score_asc": return cmpScore(a, b);
      default: return b.created_at - a.created_at;
    }
  });
  return out;
}

export type Point = { t: number; score: number; label: string };

/** Score over time for completed sessions: overall, or one rubric dimension (1-5 -> x20). */
export function chartPoints(items: SessionSummary[], skill: "overall" | Dimension): Point[] {
  const pts: Point[] = [];
  for (const s of items) {
    if (s.status !== "completed") continue;
    const v = skill === "overall" ? scoreOf(s) : typeof s.rubric?.[skill] === "number" ? Math.round(s.rubric[skill]! * 20) : null;
    if (v === null) continue;
    pts.push({ t: s.created_at, score: v, label: new Date(s.created_at * 1000).toLocaleDateString("en", { month: "short", day: "numeric" }) });
  }
  return pts.sort((a, b) => a.t - b.t);
}
