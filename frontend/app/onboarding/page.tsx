import { Suspense } from "react";
import { OnboardingFlow } from "@/components/auth/onboarding-flow";

export const metadata = { title: "Welcome | VoxRound" };

export default function Page() {
  return (
    <Suspense>
      <OnboardingFlow />
    </Suspense>
  );
}
