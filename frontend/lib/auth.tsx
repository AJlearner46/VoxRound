"use client";
/**
 * Auth client.
 *  - The access token lives in module memory only (never localStorage/cookies readable by JS).
 *  - The refresh token is an httpOnly cookie the browser sends to /auth/* (credentials: "include").
 *  - On app load and on any 401 we call /auth/refresh ONCE (single-flight across the whole app), then retry.
 *  - If refresh fails mid-session the UI shows a re-login modal that keeps the current route;
 *    on first load it redirects to /login?next=<route>.
 */
import * as React from "react";
import { API } from "./config";
import type { AuthSession, User } from "./types";

export class ApiError extends Error {
  status: number;
  code?: string;
  detail: unknown;
  constructor(status: number, detail: unknown, message: string, code?: string) {
    super(message);
    this.status = status;
    this.detail = detail;
    this.code = code;
  }
}

type Listener = (e: { type: "expired" } | { type: "user"; user: User | null }) => void;
const listeners = new Set<Listener>();
const emit: Listener = (e) => listeners.forEach((l) => l(e));

let accessToken: string | null = null;
let accessExpiresAt = 0;
let refreshing: Promise<"ok" | "denied" | "network"> | null = null;

const HINT = "ml_has_session";
/** Non-secret hint that this browser has signed in before, so signed-out visitors skip the silent refresh (and its 401). */
const hasHint = () => {
  try { return window.localStorage.getItem(HINT) === "1"; } catch { return true; }
};
const setHint = (on: boolean) => {
  try { if (on) window.localStorage.setItem(HINT, "1"); else window.localStorage.removeItem(HINT); } catch { /* blocked storage */ }
};

function setSession(s: AuthSession | null) {
  setHint(!!s);
  accessToken = s?.access_token ?? null;
  accessExpiresAt = s ? Date.now() + s.expires_in * 1000 : 0;
  emit({ type: "user", user: s?.user ?? null });
}

/** Rotate the refresh cookie and get a new access token. Single-flight. */
export function refreshSession(): Promise<"ok" | "denied" | "network"> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const r = await fetch(`${API}/auth/refresh`, { method: "POST", credentials: "include" });
        if (r.status === 409) {
          await new Promise((res) => setTimeout(res, 250 * (attempt + 1))); // another tab won the race
          continue;
        }
        if (!r.ok) {
          setSession(null);
          return "denied" as const;
        }
        setSession((await r.json()) as AuthSession);
        return "ok" as const;
      }
      return "denied" as const;
    } catch {
      return "network" as const;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** A token with ≥45 s of life left (refreshing if needed). For long-lived consumers like the WebRTC call. */
export async function getFreshToken(): Promise<string | null> {
  if (!accessToken || Date.now() > accessExpiresAt - 45_000) await refreshSession();
  return accessToken;
}

export function onAuthToken(cb: (token: string) => void): () => void {
  const l: Listener = (e) => {
    if (e.type === "user" && accessToken) cb(accessToken);
  };
  listeners.add(l);
  return () => listeners.delete(l);
}

async function parseError(r: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await r.json();
  } catch {
    /* non-JSON body */
  }
  const detail = (body as { detail?: unknown } | null)?.detail;
  let message = r.statusText || "Request failed";
  let code: string | undefined;
  if (typeof detail === "string") message = detail;
  else if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    const d = detail as { message?: string; code?: string };
    message = d.message ?? message;
    code = d.code;
  } else if (Array.isArray(detail) && detail[0]?.msg) message = String(detail[0].msg).replace(/^Value error, /, "");
  return new ApiError(r.status, detail ?? body, message, code);
}

/** fetch() against the API with the bearer token, one transparent refresh+retry on 401. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const send = () => {
    const headers = new Headers(init.headers);
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    return fetch(`${API}${path}`, { ...init, headers });
  };
  if (!accessToken) {
    const s = await refreshSession();
    if (s === "network") throw new ApiError(0, null, "Can't reach the server. Check your connection.");
    if (s !== "ok") {
      emit({ type: "expired" });
      throw new ApiError(401, null, "Session expired");
    }
  }
  let r: Response;
  try {
    r = await send();
  } catch {
    throw new ApiError(0, null, "Can't reach the server. Check your connection.");
  }
  if (r.status === 401) {
    const s = await refreshSession();
    if (s !== "ok") {
      emit({ type: "expired" });
      throw new ApiError(401, null, "Session expired");
    }
    r = await send();
  }
  if (!r.ok) throw await parseError(r);
  return r;
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await apiFetch(path, init);
  return (await r.json()) as T;
}

export function jsonBody(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

async function authCall(path: string, body: unknown): Promise<AuthSession> {
  let r: Response;
  try {
    r = await fetch(`${API}${path}`, { ...jsonBody("POST", body), credentials: "include" });
  } catch {
    throw new ApiError(0, null, "Can't reach the server. Is the backend running?");
  }
  if (!r.ok) throw await parseError(r);
  const s = (await r.json()) as AuthSession;
  setSession(s);
  return s;
}

/** Public (no bearer) JSON POST, e.g. forgot/reset password. */
export async function publicPost<T>(path: string, body: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API}${path}`, jsonBody("POST", body));
  } catch {
    throw new ApiError(0, null, "Can't reach the server. Is the backend running?");
  }
  if (!r.ok) throw await parseError(r);
  return (await r.json()) as T;
}

// ------------------------------------------------------------------ React context
type Status = "loading" | "authed" | "anon";
type Ctx = {
  user: User | null;
  status: Status;
  /** True when a refresh failed mid-session: show the re-login modal, keep the page (user stays set). */
  expired: boolean;
  /** True after an explicit logout (so guards go to plain /login, without ?next=). */
  loggedOut: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (email: string, password: string, name: string) => Promise<User>;
  logout: () => Promise<void>;
  /** Merge server-confirmed changes into the cached user (e.g. after PATCH /auth/me). */
  setUser: (u: User) => void;
};
const AuthContext = React.createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = React.useState<User | null>(null);
  const [status, setStatus] = React.useState<Status>("loading");
  const [expired, setExpired] = React.useState(false);
  const [loggedOut, setLoggedOut] = React.useState(false);
  const statusRef = React.useRef<Status>("loading");
  const explicitLogout = React.useRef(false);

  React.useEffect(() => {
    const l: Listener = (e) => {
      if (e.type === "expired") {
        if (statusRef.current === "authed") setExpired(true);
        return;
      }
      if (!e.user && statusRef.current === "authed" && !explicitLogout.current) {
        setExpired(true); // refresh was denied mid-session: keep the page, ask for the password
        return;
      }
      statusRef.current = e.user ? "authed" : "anon";
      setUserState(e.user);
      setStatus(e.user ? "authed" : "anon");
      if (e.user) {
        setExpired(false);
        setLoggedOut(false);
      }
    };
    listeners.add(l);
    if (hasHint()) {
      refreshSession().then((s) => {
        if (s === "network") setStatus("anon");
      });
    } else {
      void Promise.resolve().then(() => {
        statusRef.current = "anon";
        setStatus("anon");
      });
    }
    return () => void listeners.delete(l);
  }, []);

  const value = React.useMemo<Ctx>(
    () => ({
      user,
      status,
      expired,
      loggedOut,
      login: async (email, password) => (await authCall("/auth/login", { email, password })).user,
      signup: async (email, password, name) => (await authCall("/auth/register", { email, password, name })).user,
      logout: async () => {
        explicitLogout.current = true;
        try {
          await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include" });
        } finally {
          setLoggedOut(true);
          setSession(null);
          setExpired(false);
          explicitLogout.current = false;
        }
      },
      setUser: (u) => {
        setUserState(u);
        emit({ type: "user", user: u });
      },
    }),
    [user, status, expired, loggedOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Ctx {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
