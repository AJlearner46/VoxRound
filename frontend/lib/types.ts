/** Shapes returned by the VoxRound API (see docs/API.md). */

export type Level = "junior" | "mid" | "senior" | "staff";
export type InterviewType = "mixed" | "technical" | "system_design" | "behavioral";
export type Stage = "intro" | "resume" | "technical" | "behavioral" | "wrapup";

export type Preferences = Partial<{
  default_persona: string;
  default_minutes: number;
  captions: boolean;
  language: string;
  theme: string;
  audio_input: string;
  audio_output: string;
  noise_suppression: boolean;
  default_llm: { provider: string; model: string };
  default_stt: { provider: string; model: string };
  default_tts: { provider: string; model: string };
  audio_retention: number;
  notify_report_ready: boolean;
  notify_low_credits: boolean;
}>;

export type User = {
  id: string;
  email: string;
  name: string;
  target_role: string;
  level: Level | "";
  credits: number;
  onboarded: boolean;
  created_at: number;
  preferences: Preferences;
};

export type AuthSession = { access_token: string; token_type: "bearer"; expires_in: number; user: User };

export type Provider = {
  id: string;
  label: string;
  models: string[];
  available: boolean;
  local: boolean;
  latency_ms: number | null;
  cost: string;
  best: boolean;
};

export type Persona = {
  id: string;
  label: string;
  name: string;
  style: string;
  difficulty: number;
  tags: string[];
  tint: "violet" | "teal" | "magenta" | "silver";
  voice: string | null;
};

export type Options = {
  providers: { llm: Provider[]; stt: Provider[]; tts: Provider[] };
  roles: string[];
  levels: Level[];
  types: InterviewType[];
  personas: Persona[];
  minutes: number[];
  stages: Record<InterviewType, Stage[]>;
  credit_rule: string;
};

export type ResumeProfile = {
  skills: string[];
  highlights: string[];
  projects: string[];
  years_experience: number | null;
  sections: string[];
};
export type JDProfile = { skills: string[]; title: string };

export type SessionStatus = "created" | "live" | "evaluating" | "completed" | "empty" | "failed" | "eval_failed";
export type EvalStep = "transcribing" | "analytics" | "scoring" | "feedback" | "done";
export type HiringSignal = "strong_hire" | "hire" | "lean_no" | "no";
export type Dimension = "communication" | "technical_depth" | "problem_solving" | "ownership_impact" | "role_fit";

export type SessionSummary = {
  id: string;
  created_at: number;
  status: SessionStatus;
  role: string;
  level: Level;
  interview_type: InterviewType;
  persona: string;
  minutes: number;
  minutes_used: number | null;
  overall: number | null;
  overall_100: number | null;
  hiring_signal: HiringSignal | null;
  step: EvalStep | null;
  rubric: Partial<Record<Dimension, number>>;
  shared: boolean;
};

export type SessionConfig = {
  role: string;
  level: Level;
  persona: string;
  minutes: number;
  interview_type?: InterviewType;
  candidate_name?: string;
  focus_areas?: string[];
  llm: { provider: string; model: string };
  stt: { provider: string; model: string };
  tts: { provider: string; model: string };
  resume_profile: ResumeProfile;
  jd_profile: JDProfile;
};

export type Question = {
  n: number;
  stage: Stage | "";
  question: string;
  answer: string;
  words: number;
  score: number | null;
  worked?: string;
  improve?: string;
  stronger_answer?: string;
};

export type Analytics = {
  turns: number;
  total_words?: number;
  avg_words_per_answer?: number;
  wpm?: number | null;
  wpm_by_turn?: number[];
  wpm_assessment?: "slow" | "good pace" | "fast" | null;
  filler_total?: number;
  filler_per_100_words?: number;
  fillers?: Record<string, number>;
  thinking_pause_secs?: number;
  longest_pause_secs?: number;
  talk_ratio?: { you: number; interviewer: number } | null;
  long_answers?: number;
  one_liners?: number;
};

export type Report = {
  overall?: number | null;
  overall_100?: number | null;
  hiring_signal?: HiringSignal | null;
  weakest_dimension?: Dimension | null;
  rubric: Partial<Record<Dimension, { score: number; evidence: string; runs: number[] }>> | null;
  strengths?: string[];
  improvements?: string[];
  top_actions?: string[];
  questions?: Question[];
  better_answers?: { question: string; what_they_said: string; stronger_answer: string }[];
  analytics?: Analytics;
  error?: string;
};

export type TranscriptTurn = { role: "interviewer" | "candidate"; text: string; ts?: number; stage?: Stage };

export type SessionDetail = {
  id: string;
  status: SessionStatus;
  created_at: number;
  config: SessionConfig;
  transcript: TranscriptTurn[] | null;
  report: Report | null;
  step: EvalStep | null;
  started_at: number | null;
  ended_at: number | null;
  minutes_used: number | null;
  shared: boolean;
  share_token: string | null;
};

export type Stats = {
  interviews: number;
  minutes: number;
  avg_score: number | null;
  readiness: number | null;
  trend: number[];
  most_improved: { dimension: Dimension; label: string; delta: number } | null;
  weakest: { dimension: Dimension; label: string } | null;
  recommended: {
    dimension: Dimension;
    label: string;
    role: string;
    level: Level;
    interview_type: InterviewType;
    minutes: number;
    reason: string;
  } | null;
  last_session_id: string | null;
};

export type LedgerItem = {
  id: string;
  delta: number;
  reason: string;
  session_id: string | null;
  balance_after: number;
  created_at: number;
};

export type AuthDevice = {
  family_id: string;
  signed_in: number;
  last_active: number;
  user_agent: string;
  ip: string;
  current: boolean;
};

export const DIMENSION_LABEL: Record<Dimension, string> = {
  communication: "Communication",
  technical_depth: "Technical depth",
  problem_solving: "Problem solving",
  ownership_impact: "Ownership & impact",
  role_fit: "Role fit",
};

export const ROLE_LABEL: Record<string, string> = {
  backend: "Backend",
  frontend: "Frontend",
  fullstack: "Full-stack",
  data: "Data scientist",
  ml: "ML engineer",
  ai: "AI engineer",
  devops: "DevOps / SRE",
  pm: "Product manager",
};

export const TYPE_LABEL: Record<InterviewType, string> = {
  mixed: "Mixed",
  technical: "Technical",
  system_design: "System design",
  behavioral: "Behavioral",
};

export const STAGE_LABEL: Record<Stage, string> = {
  intro: "Intro",
  resume: "Resume",
  technical: "Technical",
  behavioral: "Behavioral",
  wrapup: "Wrap-up",
};
