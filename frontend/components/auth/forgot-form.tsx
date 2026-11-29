"use client";
import * as React from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { publicPost } from "@/lib/auth";
import { AuthLayout } from "./auth-layout";
import { Field, FormError, validEmail } from "./form-bits";

export function ForgotForm() {
  const [email, setEmail] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");
  const err = touched && !validEmail(email) ? "Enter a valid email address." : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!validEmail(email)) return;
    setBusy(true);
    setError("");
    try {
      await publicPost("/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (e2) {
      setError((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={sent ? undefined : "Enter your email and we will send a reset link."}
      footer={<Link href="/login" className="text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg">Back to log in</Link>}
    >
      {sent ? (
        <div role="status" className="flex flex-col items-center gap-4 py-2 text-center">
          <span className="grid size-12 place-items-center rounded-full border border-border-strong bg-surface-2">
            <MailCheck className="size-5 text-fg-2" />
          </span>
          <p className="text-[14px] leading-relaxed text-fg-2">
            If an account exists for <span className="text-fg">{email}</span>, a reset link is on its way. It expires in one hour.
          </p>
          <Button variant="ghost" onClick={() => setSent(false)}>Use a different email</Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <FormError message={error} />
          <Field id="email" label="Email" error={err}>
            <Input
              id="email" type="email" autoComplete="email" autoFocus value={email} placeholder="you@company.com"
              onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)}
              aria-invalid={!!err} aria-describedby={err ? "email-msg" : undefined}
            />
          </Field>
          <Button type="submit" size="lg" loading={busy} className="w-full">Send reset link</Button>
        </form>
      )}
    </AuthLayout>
  );
}
