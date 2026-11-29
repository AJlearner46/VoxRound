import { Suspense } from "react";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata = { title: "Create account | VoxRound" };

export default function Page() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
