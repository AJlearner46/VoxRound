"use client";
import * as React from "react";
import { WifiOff } from "lucide-react";

export function OfflineBanner() {
  const [online, setOnline] = React.useState(true);
  React.useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[70] flex items-center justify-center gap-2 border-b border-warning/25 bg-[#1a1608]/95 px-4 py-2 text-[13px] text-warning backdrop-blur">
      <WifiOff className="size-4" /> You&apos;re offline. Changes will sync when you reconnect.
    </div>
  );
}
