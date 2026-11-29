/** State, validation and presets for the new-interview wizard (app/app/(shell)/new). */
import {
  DIMENSION_LABEL,
  type Dimension,
  type InterviewType,
  type JDProfile,
  type Level,
  type Options,
  type Provider,
  type ResumeProfile,
  type SessionDetail,
  type User,
} from "./types";

export type Sel = { provider: string; model: string };
export type ProviderKind = "llm" | "stt" | "tts";
export type ExtractStatus = "idle" | "loading" | "error" | "done";

export type WizardState = {
  step: number; // 1..4
  maxStep: number; // furthest step reached (stepper can jump back to anything <= this)
  role: string;
  level: Level | "";
  type: InterviewType | "";
  minutes: number;
  resumeMode: "file" | "text";
  resumeFile: File | null;
  resumeText: string;
  jdText: string;
  resume: ResumeProfile | null;
  jd: JDProfile | null;
  extract: ExtractStatus;
  extractError: string;
  focus: string[];
  persona: string;
  llm: Sel;
  stt: Sel;
  tts: Sel;
};

export const STEPS = [
  { id: 1, label: "Role & level" },
  { id: 2, label: "Your context" },
  { id: 3, label: "Interviewer" },
  { id: 4, label: "Review" },
] as const;

export const MAX_RESUME_BYTES = 2 * 1024 * 1024;
export const MIN_TEXT_CHARS = 30;
export const MAX_CHIPS = 40;

export const emptyResume = (): ResumeProfile => ({
  skills: [],
  highlights: [],
  projects: [],
  years_experience: null,
  sections: [],
});
export const emptyJd = (): JDProfile => ({ skills: [], title: "" });

// ---------------------------------------------------------------- reducer
export type Action =
  | { type: "set"; patch: Partial<WizardState> }
  | { type: "go"; step: number }
  | { type: "chip"; list: "resume" | "jd" | "focus"; op: "add" | "remove"; value: string }
  | { type: "years"; value: number | null }
  | { type: "extractStart" }
  | { type: "extractDone"; resume: ResumeProfile; jd: JDProfile }
  | { type: "extractFail"; message: string };

const hasInput = (s: WizardState) =>
  (s.resumeMode === "file" ? s.resumeFile !== null : s.resumeText.trim().length >= MIN_TEXT_CHARS) ||
  s.jdText.trim().length >= MIN_TEXT_CHARS;

export function wizardReducer(s: WizardState, a: Action): WizardState {
  switch (a.type) {
    case "set": {
      const next = { ...s, ...a.patch };
      // Inputs were removed entirely: forget what we "understood" from them.
      if (hasInput(s) && !hasInput(next)) return { ...next, resume: null, jd: null, extract: "idle", extractError: "" };
      return next;
    }
    case "go":
      return { ...s, step: a.step, maxStep: Math.max(s.maxStep, a.step) };
    case "chip": {
      const v = a.value.trim().slice(0, 40);
      if (!v) return s;
      const mutate = (list: string[]) =>
        a.op === "add"
          ? list.some((x) => x.toLowerCase() === v.toLowerCase()) || list.length >= MAX_CHIPS
            ? list
            : [...list, v]
          : list.filter((x) => x !== a.value);
      if (a.list === "focus") return { ...s, focus: mutate(s.focus).slice(0, 6) };
      if (a.list === "resume") {
        const r = s.resume ?? emptyResume();
        return { ...s, resume: { ...r, skills: mutate(r.skills) } };
      }
      const j = s.jd ?? emptyJd();
      return { ...s, jd: { ...j, skills: mutate(j.skills) } };
    }
    case "years":
      return { ...s, resume: { ...(s.resume ?? emptyResume()), years_experience: a.value } };
    case "extractStart":
      return { ...s, extract: "loading", extractError: "" };
    case "extractDone":
      return { ...s, extract: "done", extractError: "", resume: a.resume, jd: a.jd };
    case "extractFail":
      return { ...s, extract: "error", extractError: a.message };
  }
}

// ---------------------------------------------------------------- defaults & presets
const modelOk = (p: Provider, m: string) => p.models.includes(m);

/** Preferred (if still valid) → best available → first available → first listed. */
export function pickSel(list: Provider[], pref?: Partial<Sel> | null): Sel {
  const pp = pref?.provider ? list.find((p) => p.id === pref.provider && p.available) : undefined;
  if (pp) return { provider: pp.id, model: pref?.model && modelOk(pp, pref.model) ? pref.model : pp.models[0] };
  const p = list.find((x) => x.available && x.best) ?? list.find((x) => x.available) ?? list[0];
  return p ? { provider: p.id, model: p.models[0] ?? "" } : { provider: "", model: "" };
}

export function defaultState(opts: Options, user: User | null): WizardState {
  const prefs = user?.preferences ?? {};
  const minutes =
    prefs.default_minutes && opts.minutes.includes(prefs.default_minutes)
      ? prefs.default_minutes
      : opts.minutes.includes(10)
        ? 10
        : (opts.minutes[0] ?? 10);
  const persona = opts.personas.some((p) => p.id === prefs.default_persona) ? (prefs.default_persona as string) : (opts.personas[0]?.id ?? "");
  return {
    step: 1,
    maxStep: 1,
    role: user?.target_role && opts.roles.includes(user.target_role) ? user.target_role : "",
    level: user?.level && opts.levels.includes(user.level) ? user.level : opts.levels.includes("mid") ? "mid" : (opts.levels[0] ?? ""),
    type: opts.types.includes("mixed") ? "mixed" : (opts.types[0] ?? ""),
    minutes,
    resumeMode: "file",
    resumeFile: null,
    resumeText: "",
    jdText: "",
    resume: null,
    jd: null,
    extract: "idle",
    extractError: "",
    focus: [],
    persona,
    llm: pickSel(opts.providers.llm, prefs.default_llm),
    stt: pickSel(opts.providers.stt, prefs.default_stt),
    tts: pickSel(opts.providers.tts, prefs.default_tts),
  };
}

type Params = { get(name: string): string | null };

/** `?role=&level=&type=&minutes=&focus=<dimension>&persona=` — every value is validated against options. */
export function applyQueryPreset(base: WizardState, params: Params, opts: Options): { state: WizardState; preset: boolean } {
  const s = { ...base };
  let preset = false;
  const role = params.get("role");
  if (role && opts.roles.includes(role)) (s.role = role), (preset = true);
  const level = params.get("level") as Level | null;
  if (level && opts.levels.includes(level)) (s.level = level), (preset = true);
  const type = params.get("type") as InterviewType | null;
  if (type && opts.types.includes(type)) (s.type = type), (preset = true);
  const minutes = Number(params.get("minutes"));
  if (minutes && opts.minutes.includes(minutes)) (s.minutes = minutes), (preset = true);
  const persona = params.get("persona");
  if (persona && opts.personas.some((p) => p.id === persona)) (s.persona = persona), (preset = true);
  const focus = params.get("focus");
  if (focus) {
    const label = (DIMENSION_LABEL as Record<string, string>)[focus as Dimension];
    if (label) (s.focus = [label]), (preset = true);
  }
  if (preset) s.step = s.role ? 2 : 1;
  s.maxStep = s.step;
  return { state: s, preset };
}

/** `?from=<sessionId>`: copy a past session's setup. Lands on the review step. */
export function applySessionPreset(base: WizardState, detail: SessionDetail, opts: Options): WizardState {
  const c = detail.config;
  const s = { ...base };
  if (opts.roles.includes(c.role)) s.role = c.role;
  if (opts.levels.includes(c.level)) s.level = c.level;
  if (c.interview_type && opts.types.includes(c.interview_type)) s.type = c.interview_type;
  if (opts.personas.some((p) => p.id === c.persona)) s.persona = c.persona;
  if (opts.minutes.includes(c.minutes)) s.minutes = c.minutes;
  s.llm = pickSel(opts.providers.llm, c.llm);
  s.stt = pickSel(opts.providers.stt, c.stt);
  s.tts = pickSel(opts.providers.tts, c.tts);
  if (c.resume_profile) s.resume = { ...emptyResume(), ...c.resume_profile };
  if (c.jd_profile) s.jd = { ...emptyJd(), ...c.jd_profile };
  s.focus = (c.focus_areas ?? []).slice(0, 6);
  s.extract = s.resume || s.jd ? "done" : "idle";
  s.step = s.role ? 4 : 1;
  s.maxStep = s.step;
  return s;
}

// ---------------------------------------------------------------- validation
export type StepIssue = string | null;

export function validateStep(s: WizardState, opts: Options, step: number): StepIssue {
  switch (step) {
    case 1:
      if (!s.role) return "Choose a role to continue.";
      if (!s.level) return "Choose a level.";
      if (!s.type) return "Choose an interview type.";
      if (!s.minutes) return "Choose a duration.";
      return null;
    case 2:
      if (s.extract === "loading") return "Still reading your context...";
      return null;
    case 3: {
      if (!s.persona) return "Choose an interviewer.";
      for (const k of ["llm", "stt", "tts"] as const) {
        const p = opts.providers[k].find((x) => x.id === s[k].provider);
        if (!p || !p.available || !p.models.includes(s[k].model)) return "Pick an available model in Advanced settings.";
      }
      return null;
    }
    default:
      return null;
  }
}

/** First step (<= upTo) that fails validation, else null. */
export function firstInvalidStep(s: WizardState, opts: Options, upTo: number): number | null {
  for (let i = 1; i <= upTo; i++) if (validateStep(s, opts, i) && i !== 2) return i;
  return null;
}

// ---------------------------------------------------------------- file validation
export function validateResumeFile(f: File): string | null {
  const name = f.name.toLowerCase();
  const okType = /\.(pdf|txt|md)$/.test(name) || ["application/pdf", "text/plain", "text/markdown"].includes(f.type);
  if (!okType) return "Use a PDF, .txt or .md file.";
  if (f.size > MAX_RESUME_BYTES) return "That file is over 2 MB. Try a smaller export.";
  if (f.size === 0) return "That file is empty.";
  return null;
}

export const fmtBytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

// ---------------------------------------------------------------- form data
function resumeSource(s: WizardState): { file?: File; text?: string } {
  if (s.resumeMode === "file" && s.resumeFile) return { file: s.resumeFile };
  if (s.resumeMode === "text" && s.resumeText.trim().length >= MIN_TEXT_CHARS) return { text: s.resumeText.trim() };
  return {};
}

export const hasExtractInput = hasInput;

export function buildExtractForm(s: WizardState): FormData {
  const fd = new FormData();
  const r = resumeSource(s);
  if (r.file) fd.set("resume_file", r.file);
  if (r.text) fd.set("resume_text", r.text);
  if (s.jdText.trim()) fd.set("jd_text", s.jdText.trim());
  return fd;
}

/** The create call: edited chips go in *_profile_json (they override extraction server-side). */
export function buildCreateForm(s: WizardState): FormData {
  const fd = buildExtractForm(s);
  fd.set("role", s.role);
  fd.set("level", s.level);
  fd.set("interview_type", s.type);
  fd.set("persona", s.persona);
  fd.set("minutes", String(s.minutes));
  fd.set("llm_provider", s.llm.provider);
  fd.set("llm_model", s.llm.model);
  fd.set("stt_provider", s.stt.provider);
  fd.set("stt_model", s.stt.model);
  fd.set("tts_provider", s.tts.provider);
  fd.set("tts_voice", s.tts.model);
  if (s.resume) {
    const yrs = s.resume.years_experience;
    fd.set(
      "resume_profile_json",
      JSON.stringify({
        skills: s.resume.skills,
        highlights: s.resume.highlights,
        projects: s.resume.projects,
        ...(typeof yrs === "number" && Number.isInteger(yrs) ? { years_experience: yrs } : {}),
      }),
    );
  }
  if (s.jd) fd.set("jd_profile_json", JSON.stringify({ skills: s.jd.skills, title: s.jd.title ?? "" }));
  if (s.focus.length) fd.set("focus_areas", s.focus.join(","));
  return fd;
}

// ---------------------------------------------------------------- draft persistence
const DRAFT_KEY = "mockloop:wizard-draft:v1";

type Draft = Omit<WizardState, "resumeFile">;

export function saveDraft(s: WizardState) {
  try {
    const { resumeFile: _file, ...rest } = s;
    void _file;
    const draft: Draft = { ...rest, extract: rest.extract === "loading" ? "idle" : rest.extract };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage unavailable or full: the draft is a convenience only */
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

/** Merge a stored draft over the defaults, dropping anything that is no longer valid. */
export function loadDraft(base: WizardState, opts: Options): WizardState {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return base;
    const d = JSON.parse(raw) as Partial<Draft>;
    const s: WizardState = { ...base };
    if (typeof d.role === "string" && opts.roles.includes(d.role)) s.role = d.role;
    if (d.level && opts.levels.includes(d.level as Level)) s.level = d.level as Level;
    if (d.type && opts.types.includes(d.type as InterviewType)) s.type = d.type as InterviewType;
    if (typeof d.minutes === "number" && opts.minutes.includes(d.minutes)) s.minutes = d.minutes;
    if (typeof d.persona === "string" && opts.personas.some((p) => p.id === d.persona)) s.persona = d.persona;
    if (d.resumeMode === "text") s.resumeMode = "text";
    if (typeof d.resumeText === "string") s.resumeText = d.resumeText.slice(0, 20000);
    if (typeof d.jdText === "string") s.jdText = d.jdText.slice(0, 20000);
    if (d.resume && Array.isArray(d.resume.skills)) s.resume = { ...emptyResume(), ...d.resume };
    if (d.jd && Array.isArray(d.jd.skills)) s.jd = { ...emptyJd(), ...d.jd };
    if (Array.isArray(d.focus)) s.focus = d.focus.filter((x) => typeof x === "string").slice(0, 6);
    for (const k of ["llm", "stt", "tts"] as const) {
      const v = d[k];
      if (v && typeof v.provider === "string") s[k] = pickSel(opts.providers[k], v);
    }
    s.extract = s.resume || s.jd ? "done" : "idle";
    const step = typeof d.step === "number" ? Math.min(4, Math.max(1, d.step)) : 1;
    // A draft can't resume past step 1 without a role, and the file itself is never stored.
    s.step = s.role ? Math.min(step, 3) : 1;
    s.maxStep = Math.max(s.step, Math.min(typeof d.maxStep === "number" ? d.maxStep : 1, 3));
    return s;
  } catch {
    return base;
  }
}
