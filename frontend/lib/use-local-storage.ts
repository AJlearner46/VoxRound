"use client";
import * as React from "react";

const EVENT = "ml-storage";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // private mode / blocked storage
  }
}

/** localStorage-backed state that is SSR-safe (server + first client render use `initial`). */
export function useLocalStorage<T>(key: string, initial: T): [T, (v: T) => void] {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const on = (e: Event) => {
        if (e.type === EVENT || (e as StorageEvent).key === key) cb();
      };
      window.addEventListener(EVENT, on);
      window.addEventListener("storage", on);
      return () => {
        window.removeEventListener(EVENT, on);
        window.removeEventListener("storage", on);
      };
    },
    [key],
  );
  const raw = React.useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = React.useMemo<T>(() => {
    if (raw === null) return initial;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return initial;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
  const set = React.useCallback(
    (v: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}
