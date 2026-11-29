"use client";
import * as React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { Question } from "@/lib/types";
import { STAGE_LABEL } from "@/lib/types";

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-3">{label}</span>
      <div className="text-[14px] leading-relaxed text-fg-2">{children}</div>
    </div>
  );
}

/** One accordion item per question. `forceOpen` expands everything (used for PDF export). */
export function QuestionList({ questions, forceOpen }: { questions: Question[]; forceOpen?: boolean }) {
  const [open, setOpen] = React.useState<string[]>([]);
  if (!questions.length) return null;
  const all = questions.map((q, i) => String(q.n ?? i + 1));
  return (
    <Card className="report-card p-6">
      <div className="mb-2">
        <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Question by question</h2>
        <p className="text-[13px] text-fg-2">Open a question to see what you said and a stronger version.</p>
      </div>
      <Accordion type="multiple" value={forceOpen ? all : open} onValueChange={setOpen}>
        {questions.map((q, i) => (
          <AccordionItem key={all[i]} value={all[i]} className="report-item">
            <AccordionTrigger>
              <span className="flex min-w-0 flex-1 items-start gap-3">
                <span className="mt-0.5 font-mono tnum text-[12px] text-fg-3">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-pretty">{q.question}</span>
                  {q.stage && <span className="mt-0.5 block text-[12px] font-normal text-fg-3">{STAGE_LABEL[q.stage]}</span>}
                </span>
                {typeof q.score === "number" && (
                  <Badge variant={q.score >= 4 ? "accent" : "neutral"} mono className="shrink-0">
                    {q.score.toFixed(1)}/5
                  </Badge>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <div className="flex flex-col gap-5">
                {q.answer && (
                  <Block label="Your answer">
                    <p className="whitespace-pre-wrap rounded-control border border-border bg-white/[0.02] p-3 text-fg">{q.answer}</p>
                  </Block>
                )}
                {(q.worked || q.improve) && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {q.worked && <Block label="What worked">{q.worked}</Block>}
                    {q.improve && <Block label="What to improve">{q.improve}</Block>}
                  </div>
                )}
                {q.stronger_answer && (
                  <div className="rounded-control border border-ring/30 bg-accent/[0.12] p-4">
                    <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#C9B6E8]">Suggested stronger answer</span>
                    <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-fg">{q.stronger_answer}</p>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  );
}
