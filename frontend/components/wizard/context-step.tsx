"use client";
import * as React from "react";
import { AlertCircle, FileText, RotateCw, UploadCloud, X } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/input";
import { MonoNumber } from "@/components/primitives/mono-number";
import { DIMENSION_LABEL } from "@/lib/types";
import { fmtBytes, MAX_CHIPS, validateResumeFile, type Action, type WizardState } from "@/lib/wizard-state";
import { ChipEditor } from "./chip-editor";
import { Field } from "./role-step";
import { Segmented } from "./radio-group";

const FOCUS_SUGGESTIONS = [...Object.values(DIMENSION_LABEL), "Scaling", "Testing"];

export function ContextStep({
  state,
  dispatch,
  onRetry,
}: {
  state: WizardState;
  dispatch: React.Dispatch<Action>;
  onRetry: () => void;
}) {
  const { resumeMode, resumeFile, resumeText, jdText, resume, jd, extract, extractError, focus } = state;
  const [drag, setDrag] = React.useState(false);
  const [fileError, setFileError] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  function accept(f: File | undefined | null) {
    if (!f) return;
    const err = validateResumeFile(f);
    setFileError(err ?? "");
    if (!err) dispatch({ type: "set", patch: { resumeFile: f } });
  }

  const showProfile = extract !== "idle" && (extract !== "done" || resume || jd);
  const skillCount = (resume?.skills.length ?? 0) + (jd?.skills.length ?? 0);

  return (
    <div className="flex flex-col gap-8">
      <p className="-mt-2 max-w-xl text-[14px] leading-relaxed text-fg-2">
        Everything here is optional, but the interviewer asks sharper questions when it knows your background. Files are read once and used only for this session.
      </p>

      <Field label="Resume">
        <Segmented
          label="Resume input method"
          value={resumeMode}
          onChange={(v) => dispatch({ type: "set", patch: { resumeMode: v } })}
          items={[
            { value: "file", label: "Upload file" },
            { value: "text", label: "Paste text" },
          ]}
          className="self-start"
        />
        {resumeMode === "file" ? (
          <>
            {resumeFile ? (
              <div className="flex items-center gap-3 rounded-card border border-border-strong bg-surface-2/60 px-4 py-3">
                <FileText aria-hidden className="size-5 shrink-0 text-fg-2" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-fg">{resumeFile.name}</p>
                  <p className="font-mono text-[12px] text-fg-3 tnum">{fmtBytes(resumeFile.size)}</p>
                </div>
                <Button
                  type="button"
                  variant="subtle"
                  size="icon-sm"
                  aria-label={`Remove ${resumeFile.name}`}
                  onClick={() => {
                    setFileError("");
                    dispatch({ type: "set", patch: { resumeFile: null } });
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                >
                  <X aria-hidden />
                </Button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  accept(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "rounded-card border border-dashed transition-colors duration-200",
                  drag ? "border-ring bg-white/[0.05]" : "border-border-strong bg-surface/40 hover:bg-surface-2/50",
                )}
              >
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className={cn("flex w-full flex-col items-center gap-2 rounded-card px-6 py-9 text-center", focusRing)}
                >
                  <UploadCloud aria-hidden className="size-6 text-fg-2" />
                  <span className="text-[14px] font-medium text-fg">Drop your resume here, or browse</span>
                  <span className="text-[12px] text-fg-3">PDF, .txt or .md · up to 2 MB</span>
                </button>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              className="sr-only"
              tabIndex={-1}
              aria-label="Resume file"
              onChange={(e) => {
                accept(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <p role="alert" className={cn("flex items-center gap-1.5 text-[13px] text-danger", !fileError && "hidden")}>
              <AlertCircle aria-hidden className="size-4" />
              {fileError}
            </p>
          </>
        ) : (
          <Textarea
            value={resumeText}
            onChange={(e) => dispatch({ type: "set", patch: { resumeText: e.target.value.slice(0, 20000) } })}
            placeholder="Paste the text of your resume"
            aria-label="Resume text"
            className="min-h-40"
          />
        )}
      </Field>

      <Field label="Job description" hint="Paste the posting you are targeting">
        <Textarea
          value={jdText}
          onChange={(e) => dispatch({ type: "set", patch: { jdText: e.target.value.slice(0, 20000) } })}
          placeholder="Paste the job description"
          aria-label="Job description"
          className="min-h-32"
        />
      </Field>

      {showProfile && (
        <section
          aria-label="What we understood"
          aria-busy={extract === "loading"}
          className="flex flex-col gap-5 rounded-card border border-border-strong bg-surface-2/40 p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[14px] font-medium text-fg">What we understood</h3>
            {extract === "loading" && <span className="text-[12px] text-fg-3">Reading your context...</span>}
          </div>

          {extract === "loading" && (
            <div className="flex flex-col gap-4" aria-hidden>
              <div className="flex gap-6">
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-24" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[64, 88, 56, 96, 72, 80, 60].map((w, i) => (
                  <Skeleton key={i} className="h-7 rounded-full" style={{ width: w }} />
                ))}
              </div>
            </div>
          )}

          {extract === "error" && (
            <div role="alert" className="flex flex-col items-start gap-3 rounded-control border border-danger/25 bg-danger/10 p-4">
              <p className="flex items-start gap-2 text-[14px] text-danger">
                <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
                {extractError || "We couldn't read that."}
              </p>
              <p className="text-[13px] text-fg-2">You can still continue; we'll read it again when the interview is created.</p>
              <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
                <RotateCw aria-hidden /> Try again
              </Button>
            </div>
          )}

          {extract === "done" && (
            <>
              <dl className="flex flex-wrap gap-x-8 gap-y-3">
                <Stat label="Skills found" value={skillCount} />
                <div className="flex flex-col gap-1">
                  <dt className="text-[12px] text-fg-3">Years of experience</dt>
                  <dd>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      inputMode="numeric"
                      value={resume?.years_experience ?? ""}
                      placeholder="—"
                      aria-label="Years of experience"
                      onChange={(e) => {
                        const n = e.target.value === "" ? null : Math.min(60, Math.max(0, Math.round(Number(e.target.value))));
                        dispatch({ type: "years", value: Number.isNaN(n) ? null : n });
                      }}
                      className="h-8 w-16 rounded-[8px] border border-border-strong bg-surface-2 px-2 font-mono text-[18px] font-medium text-fg tnum focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    />
                  </dd>
                </div>
                <Stat label="Highlights" value={resume?.highlights.length ?? 0} />
              </dl>

              <div className="flex flex-col gap-2">
                <h4 className="text-[13px] font-medium text-fg-2">From your resume</h4>
                <ChipEditor
                  label="Resume skills"
                  chips={resume?.skills ?? []}
                  onAdd={(v) => dispatch({ type: "chip", list: "resume", op: "add", value: v })}
                  onRemove={(v) => dispatch({ type: "chip", list: "resume", op: "remove", value: v })}
                  max={MAX_CHIPS}
                  emptyText="No skills detected. Add the ones you want to be asked about."
                />
              </div>
              <div className="flex flex-col gap-2">
                <h4 className="text-[13px] font-medium text-fg-2">From the job description</h4>
                <ChipEditor
                  label="Job description skills"
                  chips={jd?.skills ?? []}
                  onAdd={(v) => dispatch({ type: "chip", list: "jd", op: "add", value: v })}
                  onRemove={(v) => dispatch({ type: "chip", list: "jd", op: "remove", value: v })}
                  max={MAX_CHIPS}
                  emptyText="No required skills detected."
                />
              </div>
            </>
          )}
        </section>
      )}

      <Field label="Focus areas" hint="Optional, up to 6">
        <ChipEditor
          label="Focus areas"
          chips={focus}
          onAdd={(v) => dispatch({ type: "chip", list: "focus", op: "add", value: v })}
          onRemove={(v) => dispatch({ type: "chip", list: "focus", op: "remove", value: v })}
          placeholder="e.g. caching, leadership"
          suggestions={FOCUS_SUGGESTIONS}
          max={6}
          emptyText="No specific focus. The interviewer will cover the usual ground."
        />
      </Field>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[12px] text-fg-3">{label}</dt>
      <dd>
        <MonoNumber value={value} className="text-[18px] font-medium text-fg" />
      </dd>
    </div>
  );
}
