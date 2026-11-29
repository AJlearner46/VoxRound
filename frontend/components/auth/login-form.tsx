"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { AuthLayout } from "./auth-layout";
import { Field, FormError, OAuthButtons, safeNext, validEmail } from "./form-bits";
import { PasswordField } from "./password-field";

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { login, status } = useAuth();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [touched, setTouched] = React.useState({ email: false, password: false });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (status === "authed") router.replace(next);
  }, [status, next, router]);

  const emailErr = touched.email && !validEmail(email) ? "Enter a valid email address." : "";
  const pwErr = touched.password && !password ? "Enter your password." : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!validEmail(email) || !password) return;
    setBusy(true);
    setError("");
    try {
      await login(email.trim(), password);
      router.replace(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to keep practicing."
      footer={
        <>
          New to VoxRound?{" "}
          <Link
            href={`/signup${next !== "/app" ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg"
          >
            Create an account
          </Link>
        </>
      }
    >
      <OAuthButtons />
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormError message={error} />
        <Field id="email" label="Email" error={emailErr}>
          <Input
            id="email" type="email" autoComplete="email" autoFocus value={email} placeholder="you@company.com"
            onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            aria-invalid={!!emailErr} aria-describedby={emailErr ? "email-msg" : undefined}
          />
        </Field>
        <Field
          id="password" label="Password" error={pwErr}
          action={<Link href="/forgot-password" className="text-[12px] text-fg-3 transition-colors hover:text-fg">Forgot password?</Link>}
        >
          <PasswordField
            id="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            aria-invalid={!!pwErr} aria-describedby={pwErr ? "password-msg" : undefined}
          />
        </Field>
        <Button type="submit" size="lg" loading={busy} className="w-full">Continue</Button>
      </form>
    </AuthLayout>
  );
}
