/** Typed wrappers over the VoxRound API. Every call goes through apiFetch (bearer + refresh-on-401). */
import { API } from "./config";
import { apiFetch, apiJson, jsonBody } from "./auth";
import type {
  AuthDevice, JDProfile, LedgerItem, Options, Preferences, ResumeProfile, SessionDetail, SessionSummary, Stats, User,
} from "./types";

export { ApiError } from "./auth";

export const getOptions = () => apiJson<Options>("/api/options");
export const getStats = () => apiJson<Stats>("/api/stats");
export const listSessions = () => apiJson<SessionSummary[]>("/api/sessions");
export const getSession = (id: string) => apiJson<SessionDetail>(`/api/sessions/${id}`);
export const deleteSession = (id: string) => apiJson<{ ok: boolean }>(`/api/sessions/${id}`, { method: "DELETE" });
export const deleteSessions = (ids: string[]) =>
  apiJson<{ deleted: number }>("/api/sessions/delete", jsonBody("POST", { ids }));
export const retryEvaluation = (id: string) =>
  apiJson<{ ok: boolean }>(`/api/sessions/${id}/retry-evaluation`, { method: "POST" });
export const shareSession = (id: string) =>
  apiJson<{ token: string; path: string }>(`/api/sessions/${id}/share`, { method: "POST" });
export const unshareSession = (id: string) => apiJson<{ ok: boolean }>(`/api/sessions/${id}/share`, { method: "DELETE" });

export const extractContext = (fd: FormData) =>
  apiJson<{ resume_profile: ResumeProfile; jd_profile: JDProfile; chars: number }>("/api/extract", { method: "POST", body: fd });

export type CreateSessionResult = {
  session_id: string;
  resume_profile: ResumeProfile;
  jd_profile: JDProfile;
  cost: number;
  balance: number;
};
export const createSession = (fd: FormData) => apiJson<CreateSessionResult>("/api/sessions", { method: "POST", body: fd });

export const getBalance = () => apiJson<{ balance: number }>("/credits/balance");
export const getLedger = (limit = 50, offset = 0) =>
  apiJson<{ items: LedgerItem[] }>(`/credits/ledger?limit=${limit}&offset=${offset}`);

export const patchMe = (body: {
  name?: string; target_role?: string; level?: string; onboarded?: boolean; preferences?: Preferences;
}) => apiJson<User>("/auth/me", jsonBody("PATCH", body));
export const changePassword = (current_password: string, new_password: string) =>
  apiJson<{ ok: boolean }>("/auth/change-password", jsonBody("POST", { current_password, new_password }));
export const getDevices = () => apiJson<{ items: AuthDevice[] }>("/auth/sessions");
export const logoutOthers = () => apiJson<{ ok: boolean }>("/auth/logout-all?others_only=true", { method: "POST" });
export const exportMyData = () => apiJson<unknown>("/auth/export");
export const deleteAccount = (password: string) =>
  apiJson<{ ok: boolean }>("/auth/delete-account", jsonBody("POST", { password }));

/** Public (no auth): a shared, read-only scorecard. */
export async function getSharedReport(token: string) {
  const r = await fetch(`${API}/share/${encodeURIComponent(token)}`);
  if (!r.ok) throw new Error(r.status === 404 ? "This link doesn't exist or was revoked." : "Could not load report");
  return (await r.json()) as {
    created_at: number;
    config: { role: string; level: string; persona: string; minutes: number; interview_type?: string };
    report: SessionDetail["report"];
    minutes_used: number | null;
  };
}

export { apiFetch };
