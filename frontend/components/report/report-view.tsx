"use client";
import * as React from "react";
import type { Report, TranscriptTurn } from "@/lib/types";
import { dimensionLabel, overall100, practiceHref, reportActions, reportQuestions, weakestDimension } from "@/lib/report-utils";
import { ReportHero, type ReportConfig } from "./hero";
import { RubricBars } from "./rubric";
import { SpeakingAnalytics } from "./speaking";
import { QuestionList } from "./questions";
import { StrengthsList, TopActions } from "./actions";
import { TranscriptPanel } from "./transcript";

/**
 * The scorecard body, shared by /app/session/[id] and the public /share/[token] page.
 * Everything is optional-safe: older reports may lack newer fields.
 */
export function ReportView({
  report,
  config,
  minutesUsed,
  createdAt,
  transcript,
  personaName,
  readOnly,
  expandAll,
}: {
  report: Report;
  config: ReportConfig;
  minutesUsed: number | null;
  createdAt: number;
  transcript?: TranscriptTurn[] | null;
  personaName?: string;
  /** Shared view: no "practice" CTA, no transcript. */
  readOnly?: boolean;
  /** Expand every accordion item (PDF export). */
  expandAll?: boolean;
}) {
  const weakest = weakestDimension(report);
  const actions = reportActions(report);
  const questions = reportQuestions(report);
  const cta = readOnly ? undefined : practiceHref(config, weakest);
  return (
    <div className="flex flex-col gap-6">
      <ReportHero
        config={config}
        score={overall100(report)}
        signal={report.hiring_signal}
        minutesUsed={minutesUsed}
        createdAt={createdAt}
        personaName={personaName}
      />
      <TopActions actions={actions} practiceHref={cta} weakestLabel={weakest ? dimensionLabel(weakest) : null} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {report.rubric && <RubricBars rubric={report.rubric} weakest={weakest} />}
        {report.analytics && <SpeakingAnalytics analytics={report.analytics} />}
      </div>
      <QuestionList questions={questions} forceOpen={expandAll} />
      <StrengthsList items={report.strengths ?? []} />
      {!readOnly && transcript && transcript.length > 0 && <TranscriptPanel turns={transcript} personaName={personaName} />}
    </div>
  );
}
