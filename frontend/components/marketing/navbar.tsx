"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, EASE, focusRing } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { Logo } from "./logo";

const LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
];

function subscribeScroll(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
}
const scrolledSnapshot = () => window.scrollY > 8;

export function MarketingNavbar() {
  const scrolled = React.useSyncExternalStore(subscribeScroll, scrolledSnapshot, () => false);
  const { status } = useAuth();
  const authed = status === "authed";
  const [open, setOpen] = React.useState(false);
  const toggleRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const linkCls = cn("rounded-control px-3 py-2 text-[14px] text-fg-2 transition-colors hover:text-fg", focusRing);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6">
      <div
        className={cn(
          "mx-auto max-w-6xl rounded-2xl border transition-[background-color,border-color,box-shadow] duration-200 ease-soft",
          scrolled || open ? "glass" : "border-transparent bg-transparent",
        )}
      >
        <nav aria-label="Primary" className="flex h-14 items-center justify-between gap-4 pl-4 pr-2.5">
          <Logo />
          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkCls}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1.5">
            {authed ? (
              <Button asChild variant="secondary" size="sm" className="hidden md:inline-flex">
                <Link href="/app">Go to app</Link>
              </Button>
            ) : (
              <>
                <Link href="/login" className={cn(linkCls, "hidden md:inline-block")}>
                  Log in
                </Link>
                <Button asChild variant="secondary" size="sm" className="hidden md:inline-flex">
                  <Link href="/signup">Get started</Link>
                </Button>
              </>
            )}
            <Button
              ref={toggleRef}
              variant="subtle"
              size="icon"
              className="md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </nav>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="overflow-hidden md:hidden"
            >
              <div className="flex flex-col gap-1 border-t border-border p-3">
                {LINKS.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={cn(linkCls, "py-3 text-[15px]")}>
                    {l.label}
                  </Link>
                ))}
                <div className="mt-2 flex flex-col gap-2">
                  {authed ? (
                    <Button asChild variant="secondary" size="lg">
                      <Link href="/app" onClick={() => setOpen(false)}>
                        Go to app
                      </Link>
                    </Button>
                  ) : (
                    <>
                      <Button asChild variant="secondary" size="lg">
                        <Link href="/signup" onClick={() => setOpen(false)}>
                          Get started
                        </Link>
                      </Button>
                      <Button asChild variant="ghost" size="lg">
                        <Link href="/login" onClick={() => setOpen(false)}>
                          Log in
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
