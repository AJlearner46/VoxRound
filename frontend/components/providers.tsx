"use client";
import { AuthProvider } from "@/lib/auth";
import { TooltipProvider } from "@/components/ui/tooltip";
import { OfflineBanner } from "@/components/layout/offline-banner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <TooltipProvider>
        <OfflineBanner />
        {children}
      </TooltipProvider>
    </AuthProvider>
  );
}
