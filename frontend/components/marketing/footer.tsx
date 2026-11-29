import Link from "next/link";
import { cn, focusRing } from "@/lib/utils";
import { Container } from "./section";
import { Logo } from "./logo";

const COLS = [
  {
    title: "Product",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/docs", label: "Docs" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/privacy", label: "Privacy" },
      { href: "/legal/terms", label: "Terms" },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-elevated/60">
      <Container className="py-14 md:py-16">
        <div className="flex flex-col gap-12 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-[14px] leading-relaxed text-fg-2">
              A voice AI interviewer that listens, follows up, and scores you after the call.
            </p>
          </div>
          <nav aria-label="Footer" className="flex gap-16">
            {COLS.map((c) => (
              <div key={c.title}>
                <h2 className="mb-4 text-[12px] font-medium uppercase tracking-[0.14em] text-fg-3">{c.title}</h2>
                <ul className="space-y-2.5">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={cn("rounded-control text-[14px] text-fg-2 transition-colors hover:text-fg", focusRing)}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-14 border-t border-border pt-6 text-[12px] text-fg-3">VoxRound. Practice interviews with a voice AI.</p>
      </Container>
    </footer>
  );
}
