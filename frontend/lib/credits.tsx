"use client";
import * as React from "react";
import { getBalance } from "./api";
import { useAuth } from "./auth";
import { LOW_CREDITS } from "./config";

type Ctx = {
  balance: number;
  isLow: boolean;
  /** Re-read the balance from the server (after an interview ends, a purchase, etc.). */
  refresh: () => Promise<void>;
  /** Locally adjust the balance for instant feedback; call refresh() afterwards. */
  adjust: (delta: number) => void;
};
const CreditsContext = React.createContext<Ctx | null>(null);

export function CreditsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  // Server-confirmed balance wins once we have one; until then fall back to the profile's value.
  const [fresh, setFresh] = React.useState<number | null>(null);
  const balance = fresh ?? user?.credits ?? 0;

  const refresh = React.useCallback(async () => {
    try {
      setFresh((await getBalance()).balance);
    } catch {
      /* keep last known balance */
    }
  }, []);

  React.useEffect(() => {
    let live = true;
    const pull = () =>
      getBalance().then((r) => live && setFresh(r.balance)).catch(() => undefined);
    pull();
    window.addEventListener("focus", pull);
    return () => {
      live = false;
      window.removeEventListener("focus", pull);
    };
  }, []);

  const value = React.useMemo(
    () => ({
      balance,
      isLow: balance < LOW_CREDITS,
      refresh,
      adjust: (d: number) => setFresh(Math.max(0, balance + d)),
    }),
    [balance, refresh],
  );
  return <CreditsContext.Provider value={value}>{children}</CreditsContext.Provider>;
}

export function useCredits(): Ctx {
  const c = React.useContext(CreditsContext);
  if (!c) throw new Error("useCredits must be used inside <CreditsProvider>");
  return c;
}
