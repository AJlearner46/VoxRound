import * as React from "react";
import { MarketingNavbar } from "./navbar";
import { MarketingFooter } from "./footer";
import { Container } from "./section";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";

/** Navbar + footer wrapper for every public sub-page. */
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MarketingNavbar />
      <main id="main" className="relative overflow-x-clip">
        {children}
      </main>
      <MarketingFooter />
    </>
  );
}

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <header className="relative pb-12 pt-36 md:pb-16 md:pt-44">
      <GlowBackdrop position="top" size={720} intensity={0.55} />
      <Container>
        <p className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-fg-3">{eyebrow}</p>
        <SilverHeading as="h1" size="display">
          {title}
        </SilverHeading>
        {description && <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-fg-2">{description}</p>}
      </Container>
    </header>
  );
}

/** Long-form text column for legal + docs pages. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <Container className="pb-24 md:pb-32">
      <div className="max-w-[68ch] space-y-5 text-[15px] leading-[1.7] text-fg-2 [&_a]:text-fg [&_a]:underline [&_a]:decoration-border-strong [&_a]:underline-offset-4 hover:[&_a]:decoration-fg [&_h2]:mb-0 [&_h2]:mt-12 [&_h2]:text-[22px] [&_h2]:text-fg [&_h3]:mt-8 [&_h3]:text-[16px] [&_h3]:text-fg [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_strong]:font-medium [&_strong]:text-fg [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:marker:text-fg-3">
        {children}
      </div>
    </Container>
  );
}

export function DraftNotice() {
  return (
    <div className="rounded-card border border-warning/25 bg-warning/[0.06] px-4 py-3 text-[13px] leading-relaxed text-fg-2">
      <strong className="font-medium text-warning">Draft template.</strong> This text describes how the product is designed to work and has not
      yet been reviewed by counsel. It is not legal advice and may change before launch.
    </div>
  );
}
