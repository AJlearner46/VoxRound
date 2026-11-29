import { Suspense } from "react";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata = { title: "Reset password | VoxRound" };

export default function Page() {
  return (
    <Suspense>
      <ForgotForm />
    </Suspense>
  );
}
