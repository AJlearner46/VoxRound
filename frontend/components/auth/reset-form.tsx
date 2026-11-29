"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicPost } from "@/lib/auth";
import { AuthLayout } from "./auth-layout";
import { Field, FormError } from "./form-bits";
import { PasswordField, StrengthMeter } from "./password-field";

export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [pw, setPw] = React.useState("");
  const [pw2, setPw2] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");

  const e1 = touched && pw.length < 8 ? "Use at least 8 characters." : "";
  const e2 = touched && pw2 !== pw ? "Passwords do not match." : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (pw.length < 8 || pw !== pw2) return;
    setBusy(true);
    setError("");
    try {
      await publicPost("/auth/reset-password", { token, new_password: pw });
      setDone(true);
      setTimeout(() => router.replace("/login"), 1800);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (!token)
    return (
      <AuthLayout
        title="Link not valid"
        subtitle="This reset link is missing its token. Request a new one."
        footer={<Link href="/login" className="underline underline-offset-4 hover:text-fg">Back to log in</Link>}
      >
        <Button asChild size="lg"><Link href="/forgot-password">Request a new link</Link></Button>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title={done ? "Password updated" : "Choose a new password"}
      subtitle={done ? "Redirecting you to log in..." : "You will be signed out of all other devices."}
    >
      {done ? (
        <div role="status" className="grid place-items-center py-4"><CheckCircle2 className="size-10 text-success" /></div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <FormError message={error} />
          <Field id="pw" label="New password" error={e1}>
            <PasswordField id="pw" autoComplete="new-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!e1} />
            <StrengthMeter password={pw} />
          </Field>
          <Field id="pw2" label="Confirm password" error={e2}>
            <PasswordField id="pw2" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-invalid={!!e2} />
          </Field>
          <Button type="submit" size="lg" loading={busy} className="w-full">Update password</Button>
        </form>
      )}
    </AuthLayout>
  );
}
