import { Suspense } from "react";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata = { title: "New password | VoxRound" };

export default function Page() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
