"use client";
import { useAuth } from "@/lib/auth";

/** Switches marketing CTAs between signup and in-app destinations. */
export function useCta() {
  const { status } = useAuth();
  const authed = status === "authed";
  return {
    authed,
    startHref: authed ? "/app/new" : "/signup",
    startLabel: authed ? "Start an interview" : "Start free interview",
  };
}
