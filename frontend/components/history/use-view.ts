"use client";
import * as React from "react";

export type ViewMode = "table" | "cards";
const KEY = "mockloop.history.view";
const listeners = new Set<() => void>();

function read(): ViewMode {
  try {
    return localStorage.getItem(KEY) === "cards" ? "cards" : "table";
  } catch {
    return "table";
  }
}

/** Table/cards preference persisted in localStorage (SSR-safe, no effect-setState). */
export function useViewMode(): [ViewMode, (v: ViewMode) => void] {
  const view = React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      window.addEventListener("storage", cb);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", cb);
      };
    },
    read,
    () => "table" as ViewMode,
  );
  const set = React.useCallback((v: ViewMode) => {
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* private mode: preference just isn't remembered */
    }
    listeners.forEach((l) => l());
  }, []);
  return [view, set];
}
