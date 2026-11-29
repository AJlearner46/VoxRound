"use client";
import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { ReloginModal } from "./relogin-modal";

export function BootScreen({ label = "Loading your workspace" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid min-h-dvh place-items-center bg-bg">
      <div className="flex flex-col items-center gap-6">
        <VoiceOrb state="thinking" size={88} label="" />
        <p className="text-[13px] text-fg-3">{label}</p>
      </div>
    </div>
  );
}

/** Guards /app/**: signed-out -> /login?next=<route>; not onboarded -> /onboarding; mid-session expiry -> re-login modal. */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { status, user, loggedOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const needsOnboarding = status === "authed" && !!user && !user.onboarded;

  React.useEffect(() => {
    const here = `${pathname}${typeof window !== "undefined" ? window.location.search : ""}`;
    if (status === "anon") {
      router.replace(loggedOut ? "/login" : `/login?next=${encodeURIComponent(here)}`);
    } else if (needsOnboarding) {
      router.replace(`/onboarding?next=${encodeURIComponent(here)}`);
    }
  }, [status, needsOnboarding, loggedOut, pathname, router]);

  if (status !== "authed" || needsOnboarding) return <BootScreen />;
  return (
    <>
      {children}
      <ReloginModal />
    </>
  );
}
