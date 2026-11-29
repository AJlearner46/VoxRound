/** Pure helpers shared by the report view, the public share page and History. */
import type { Dimension, HiringSignal, InterviewType, Question, Report, SessionStatus } from "./types";
import { DIMENSION_LABEL, ROLE_LABEL, TYPE_LABEL } from "./types";
import { titleCase } from "./format";

export const DIMENSIONS: Dimension[] = ["communication", "technical_depth", "problem_solving", "ownership_impact", "role_fit"];

/** 0-100 overall score; falls back to the 1-5 score x20 for older reports. */
export function overall100(r: { overall_100?: number | null; overall?: number | null } | null | undefined): number | null {
  if (!r) return null;
  if (typeof r.overall_100 === "number") return Math.round(r.overall_100);
  if (typeof r.overall === "number") return Math.round(r.overall * 20);
  return null;
}

export const SIGNALS: { id: HiringSignal; label: string }[] = [
  { id: "strong_hire", label: "Strong hire" },
  { id: "hire", label: "Hire" },
  { id: "lean_no", label: "Lean no" },
  { id: "no", label: "No" },
];
export const signalLabel = (s: HiringSignal | null | undefined) => SIGNALS.find((x) => x.id === s)?.label ?? null;

/** Weakest dimension: the reported one, else the lowest rubric score. */
export function weakestDimension(report: Report | null | undefined): Dimension | null {
  if (!report) return null;
  if (report.weakest_dimension) return report.weakest_dimension;
  const rubric = report.rubric;
  if (!rubric) return null;
  let best: Dimension | null = null;
  for (const d of DIMENSIONS) {
    const s = rubric[d]?.score;
    if (typeof s === "number" && (best === null || s < (rubric[best]?.score ?? 99))) best = d;
  }
  return best;
}

export const dimensionLabel = (d: string) => DIMENSION_LABEL[d as Dimension] ?? titleCase(d);
export const roleLabel = (r: string) => ROLE_LABEL[r] ?? titleCase(r);
export const typeLabel = (t: string | undefined) => (t ? (TYPE_LABEL[t as InterviewType] ?? titleCase(t)) : "Mixed");

/** Questions for the accordion; older reports only have `better_answers`. */
export function reportQuestions(report: Report): Question[] {
  if (report.questions?.length) return report.questions;
  return (report.better_answers ?? []).map((b, i) => ({
    n: i + 1,
    stage: "" as const,
    question: b.question,
    answer: b.what_they_said,
    words: b.what_they_said ? b.what_they_said.split(/\s+/).length : 0,
    score: null,
    stronger_answer: b.stronger_answer,
  }));
}

export const reportActions = (report: Report): string[] =>
  (report.top_actions?.length ? report.top_actions : (report.improvements ?? [])).slice(0, 3);

export function practiceHref(cfg: { role: string; level: string; interview_type?: string }, weakest: Dimension | null): string {
  const q = new URLSearchParams({ role: cfg.role, level: cfg.level, type: cfg.interview_type ?? "mixed", minutes: "15" });
  if (weakest) q.set("focus", weakest);
  return `/app/new?${q.toString()}`;
}

export const IN_PROGRESS: SessionStatus[] = ["created", "live", "evaluating"];
export const isActive = (s: SessionStatus) => IN_PROGRESS.includes(s);

/** Talk ratio may be fractions or percentages: normalise to percent of the total. */
export function talkPercent(t: { you: number; interviewer: number } | null | undefined): { you: number; interviewer: number } | null {
  if (!t) return null;
  const total = t.you + t.interviewer;
  if (!total) return null;
  const you = Math.round((t.you / total) * 100);
  return { you, interviewer: 100 - you };
}
export const titleCaseId = titleCase;
