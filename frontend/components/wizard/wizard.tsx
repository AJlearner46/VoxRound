"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { EASE } from "@/lib/utils";
import { ApiError, createSession, extractContext } from "@/lib/api";
import { useCredits } from "@/lib/credits";
import type { Options } from "@/lib/types";
import {
  buildCreateForm,
  buildExtractForm,
  clearDraft,
  firstInvalidStep,
  hasExtractInput,
  saveDraft,
  STEPS,
  validateStep,
  wizardReducer,
  type WizardState,
} from "@/lib/wizard-state";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/primitives/glass-card";
import { PageHeader } from "@/components/primitives/page-header";
import { ContextStep } from "./context-step";
import { InterviewerStep } from "./interviewer-step";
import { ReviewStep, type SubmitIssue } from "./review-step";
import { RoleStep } from "./role-step";
import { Stepper } from "./stepper";
import { SummaryCard } from "./summary-card";

const COPY: Record<number, { title: string; blurb: string }> = {
  1: { title: "Role & level", blurb: "Set the scene. This shapes the questions and how hard they push." },
  2: { title: "Your context", blurb: "Give the interviewer something real to work with." },
  3: { title: "Your interviewer", blurb: "Pick who you will talk to." },
  4: { title: "Review & mic check", blurb: "One last look, then step into the room." },
};

function keyOf(s: WizardState) {
  const f = s.resumeFile ? `${s.resumeFile.name}:${s.resumeFile.size}:${s.resumeFile.lastModified}` : "";
  return `${s.resumeMode}|${f}|${s.resumeMode === "text" ? s.resumeText.trim() : ""}|${s.jdText.trim()}`;
}

export function Wizard({ options, initial }: { options: Options; initial: WizardState }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { balance, isLow, refresh } = useCredits();
  const [state, dispatch] = React.useReducer(wizardReducer, initial);
  const [showError, setShowError] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [issue, setIssue] = React.useState<SubmitIssue>(null);
  const [nonce, setNonce] = React.useState(0);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const mounted = React.useRef(false);

  // ---- extraction: runs for file changes immediately, for pasted text after a short pause
  const extractKey = keyOf(state);
  // A restored draft already has (possibly edited) chips for its inputs: don't re-extract over them on mount.
  const restoredKey = React.useRef<string | null>(initial.extract === "done" ? keyOf(initial) : null);
  const stateRef = React.useRef(state);
  React.useEffect(() => {
    stateRef.current = state;
  });

  React.useEffect(() => {
    if (!hasExtractInput(stateRef.current)) return;
    if (restoredKey.current === extractKey && nonce === 0) return;
    restoredKey.current = null;
    let live = true;
    const delay = stateRef.current.resumeMode === "file" && stateRef.current.resumeFile && !stateRef.current.jdText ? 0 : 700;
    const t = setTimeout(async () => {
      dispatch({ type: "extractStart" });
      try {
        const r = await extractContext(buildExtractForm(stateRef.current));
        if (live) dispatch({ type: "extractDone", resume: r.resume_profile, jd: r.jd_profile });
      } catch (e) {
        if (live) dispatch({ type: "extractFail", message: e instanceof Error ? e.message : "Couldn't read your context." });
      }
    }, delay);
    return () => {
      clearTimeout(t);
      live = false;
    };
  }, [extractKey, nonce]);

  // ---- draft persistence (debounced; sessionStorage only, never the file)
  React.useEffect(() => {
    const t = setTimeout(() => saveDraft(state), 400);
    return () => clearTimeout(t);
  }, [state]);

  // ---- focus the step heading when the step changes (not on first paint)
  React.useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    headingRef.current?.focus({ preventScroll: false });
  }, [state.step]);

  const step = state.step;
  const stepIssue = validateStep(state, options, step);

  function goTo(n: number) {
    setShowError(false);
    setIssue(null);
    dispatch({ type: "go", step: n });
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }

  function next() {
    if (stepIssue) {
      setShowError(true);
      return;
    }
    goTo(Math.min(4, step + 1));
  }

  function jump(n: number) {
    if (n <= step) return goTo(n);
    const bad = firstInvalidStep(state, options, n - 1);
    if (bad) {
      goTo(bad);
      setShowError(true);
    } else goTo(n);
  }

  async function submit() {
    const bad = firstInvalidStep(state, options, 3);
    if (bad) {
      goTo(bad);
      setShowError(true);
      return;
    }
    setSubmitting(true);
    setIssue(null);
    try {
      const r = await createSession(buildCreateForm(state));
      clearDraft();
      void refresh();
      router.push(`/app/room/${r.session_id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "insufficient_credits") {
        const d = e.detail as { detail?: { needed?: number; balance?: number }; needed?: number; balance?: number } | null;
        const needed = d?.needed ?? d?.detail?.needed ?? state.minutes;
        const have = d?.balance ?? d?.detail?.balance ?? balance;
        setIssue({ message: `You need ${needed} credits for this interview but have ${have}.`, credits: true });
        void refresh();
      } else {
        setIssue({ message: e instanceof Error ? e.message : "Couldn't create the interview. Try again.", credits: false });
      }
      setSubmitting(false);
    }
  }

  const copy = COPY[step];
  const patch = (p: Partial<WizardState>) => dispatch({ type: "set", patch: p });

  return (
    <div className="w-full pb-28 pt-0 md:pb-12">
      <PageHeader title="New interview" description="Four quick steps, about two minutes." className="mb-8" />
      <div className="mb-8">
        <Stepper step={step} maxStep={state.maxStep} onGo={jump} />
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_320px]">
        <GlassCard padding="lg" radius="panel" className="min-w-0">
          <motion.div
            key={step}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="flex flex-col gap-8"
          >
            <div className="flex flex-col gap-1.5">
              <p className="font-mono text-[12px] text-fg-3 tnum">
                Step {step} of {STEPS.length}
              </p>
              <h2 ref={headingRef} tabIndex={-1} className="text-[24px] font-semibold tracking-[-0.03em] text-fg focus-visible:outline-none">
                {copy.title}
              </h2>
              <p className="text-[14px] text-fg-2">{copy.blurb}</p>
            </div>

            {step === 1 && (
              <RoleStep
                options={options}
                role={state.role}
                level={state.level}
                type={state.type}
                minutes={state.minutes}
                showError={showError}
                onChange={(p) => patch({ role: p.role ?? state.role, level: p.level ?? state.level, type: p.type ?? state.type, minutes: p.minutes ?? state.minutes })}
              />
            )}
            {step === 2 && <ContextStep state={state} dispatch={dispatch} onRetry={() => setNonce((n) => n + 1)} />}
            {step === 3 && (
              <InterviewerStep
                options={options}
                state={state}
                onPersona={(id) => patch({ persona: id })}
                onProvider={(k, v) => patch({ [k]: v })}
              />
            )}
            {step === 4 && (
              <ReviewStep
                options={options}
                state={state}
                balance={balance}
                isLow={isLow}
                submitting={submitting}
                issue={issue}
                onEdit={goTo}
                onSubmit={() => void submit()}
              />
            )}

            {step < 4 && (
              <div className="flex flex-col-reverse items-stretch gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                {step > 1 ? (
                  <Button type="button" variant="ghost" onClick={() => goTo(step - 1)}>
                    <ArrowLeft aria-hidden /> Back
                  </Button>
                ) : (
                  <span />
                )}
                <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
                  <p role="alert" className="text-[13px] text-danger">
                    {showError && stepIssue ? stepIssue : ""}
                  </p>
                  <Button type="button" onClick={next} aria-disabled={stepIssue ? true : undefined}>
                    {step === 2 && !state.resume && !state.jd && !state.resumeFile && !state.resumeText && !state.jdText ? "Skip for now" : "Next"}
                    <ArrowRight aria-hidden />
                  </Button>
                </div>
              </div>
            )}
            {step === 4 && (
              <div className="border-t border-border pt-6">
                <Button type="button" variant="ghost" onClick={() => goTo(3)}>
                  <ArrowLeft aria-hidden /> Back
                </Button>
              </div>
            )}
          </motion.div>
        </GlassCard>

        <SummaryCard state={state} options={options} balance={balance} isLow={isLow} />
      </div>
    </div>
  );
}
