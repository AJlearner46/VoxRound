"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { FREE_CREDITS } from "@/lib/config";
import { AuthLayout } from "./auth-layout";
import { Field, FormError, OAuthButtons, safeNext, validEmail } from "./form-bits";
import { PasswordField, StrengthMeter, passwordScore } from "./password-field";

export function SignupForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { signup, status } = useAuth();
  const [v, setV] = React.useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const justSignedUp = React.useRef(false);

  React.useEffect(() => {
    // Someone already signed in has no business here; a fresh signup goes to onboarding instead.
    if (status === "authed" && !justSignedUp.current) router.replace(next);
  }, [status, next, router]);

  const errs = {
    email: touched.email && !validEmail(v.email) ? "Enter a valid email address." : "",
    password: touched.password && passwordScore(v.password).score < 1 ? "Use at least 8 characters." : "",
  };
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!validEmail(v.email) || v.password.length < 8) return;
    setBusy(true);
    setError("");
    try {
      justSignedUp.current = true;
      await signup(v.email.trim(), v.password, v.name.trim());
      router.replace(`/onboarding${next !== "/app" ? `?next=${encodeURIComponent(next)}` : ""}`);
    } catch (err) {
      justSignedUp.current = false;
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle={`Start with ${FREE_CREDITS} free credits, enough for a full ${FREE_CREDITS}-minute interview.`}
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg">Log in</Link>
        </>
      }
    >
      <OAuthButtons />
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FormError message={error} />
        <Field id="name" label="Name">
          <Input id="name" autoComplete="name" autoFocus value={v.name} onChange={set("name")} placeholder="Ada Lovelace" maxLength={60} />
        </Field>
        <Field id="email" label="Email" error={errs.email}>
          <Input
            id="email" type="email" autoComplete="email" value={v.email} onChange={set("email")} onBlur={blur("email")}
            placeholder="you@company.com" aria-invalid={!!errs.email} aria-describedby={errs.email ? "email-msg" : undefined}
          />
        </Field>
        <Field id="password" label="Password" error={errs.password} hint={errs.password ? undefined : "At least 8 characters. Longer is stronger."}>
          <PasswordField
            id="password" autoComplete="new-password" value={v.password} onChange={set("password")} onBlur={blur("password")}
            aria-invalid={!!errs.password} aria-describedby="password-msg"
          />
          <StrengthMeter password={v.password} />
        </Field>
        <Button type="submit" size="lg" loading={busy} className="w-full">Create account</Button>
        <p className="text-center text-[12px] leading-relaxed text-fg-3">
          By continuing you agree to the{" "}
          <Link href="/legal/terms" className="underline underline-offset-2 hover:text-fg">Terms</Link> and{" "}
          <Link href="/legal/privacy" className="underline underline-offset-2 hover:text-fg">Privacy Policy</Link>.
        </p>
      </form>
    </AuthLayout>
  );
}
