"use client";
import * as React from "react";
import { ApiError } from "./auth";

export type AsyncState<T> = {
  data: T | null;
  error: ApiError | Error | null;
  loading: boolean;
  reload: () => void;
  setData: (updater: T | null | ((prev: T | null) => T | null)) => void;
};

type Result<T> = { token: string; data: T | null; error: ApiError | Error | null };

/**
 * Minimal data hook: loading → data | error, with reload().
 * Stale data stays visible while a reload is in flight; responses from superseded requests are dropped.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: React.DependencyList): AsyncState<T> {
  const [tick, setTick] = React.useState(0);
  const [result, setResult] = React.useState<Result<T> | null>(null);
  // A key per (deps, tick): "is the stored result for the current request?" without effect-setState.
  const depsKey = JSON.stringify(deps); // deps are primitives (ids, filters) by convention
  const token = `${depsKey}#${tick}`;
  const run = React.useEffectEvent(fn);

  React.useEffect(() => {
    let live = true;
    run().then(
      (data) => live && setResult({ token, data, error: null }),
      (error) => live && setResult((r) => ({ token, data: r?.data ?? null, error })),
    );
    return () => {
      live = false;
    };
  }, [token]);

  const current = result?.token === token;
  return {
    data: result?.data ?? null,
    error: current ? result.error : null,
    loading: !current,
    reload: React.useCallback(() => setTick((t) => t + 1), []),
    setData: (updater) =>
      setResult((r) => ({
        token: r?.token ?? token,
        error: null,
        data: typeof updater === "function" ? (updater as (p: T | null) => T | null)(r?.data ?? null) : updater,
      })),
  };
}
