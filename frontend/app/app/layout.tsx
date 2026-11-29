import { ProtectedRoute } from "@/components/auth/protected-route";
import { CreditsProvider } from "@/lib/credits";

/** Everything under /app requires a signed-in, onboarded user. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <CreditsProvider>{children}</CreditsProvider>
    </ProtectedRoute>
  );
}
