import type { Metadata } from "next";
import { GlassCard } from "@/components/primitives/glass-card";
import { PageShell, PageHero } from "@/components/marketing/page-shell";
import { Section, SectionHeader } from "@/components/marketing/section";
import { Reveal } from "@/components/marketing/reveal";
import { PackCards } from "@/components/marketing/pack-cards";
import { FaqList, PRICING_FAQ } from "@/components/marketing/faq";
import { FREE_CREDITS } from "@/lib/config";
import { CREDIT_RULE } from "@/lib/packs";
import { FinalCta } from "@/components/landing/final-cta";

export const metadata: Metadata = {
  title: "Pricing: VoxRound",
  description: "Simple credit packs. One credit is one interview minute, and analysis is included.",
};

const EXAMPLES = [
  ["Quick drill", 10],
  ["Standard interview", 20],
  ["Full loop", 30],
] as const;

export default function PricingPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Pricing"
        title="Pay for the minutes you practice"
        description={`${CREDIT_RULE} New accounts start with ${FREE_CREDITS} free credits.`}
      />

      <Section className="!pt-4 md:!pt-4" labelledBy="packs-title">
        <h2 id="packs-title" className="sr-only">
          Credit packs
        </h2>
        <PackCards />
        <p className="mt-6 text-[13px] text-fg-3">Prices are placeholders until payments are connected. Credit amounts follow the rule above.</p>
      </Section>

      <Section labelledBy="credits-title">
        <SectionHeader
          id="credits-title"
          eyebrow="How credits work"
          title="One credit, one minute"
          description="You pick a duration when you set up an interview. The cost is shown before you enter the room."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["Estimate", "Setup shows the credit cost for the duration you chose, and your balance is checked before you enter the room."],
            ["Interview", "Credits are used for minutes you actually spend in the room. End early and you are only charged for the time used."],
            ["Analysis", "Scoring, speaking analytics and suggested answers run after the call and cost nothing extra. A session that fails on our side is free."],
          ].map(([t, b], i) => (
            <Reveal key={t} index={i} className="h-full">
              <GlassCard className="h-full">
                <span className="font-mono text-[12px] tnum text-fg-3">0{i + 1}</span>
                <h3 className="mt-2 text-[17px] tracking-[-0.02em] text-fg">{t}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{b}</p>
              </GlassCard>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <GlassCard padding="none" className="mt-5 overflow-hidden">
            <table className="w-full text-left text-[14px]">
              <caption className="sr-only">Credits per interview length</caption>
              <thead>
                <tr className="border-b border-border text-[12px] uppercase tracking-[0.12em] text-fg-3">
                  <th scope="col" className="px-5 py-3 font-medium">
                    Interview
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Minutes
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Credits
                  </th>
                </tr>
              </thead>
              <tbody>
                {EXAMPLES.map(([n, m]) => (
                  <tr key={n} className="border-b border-border last:border-b-0">
                    <th scope="row" className="px-5 py-3 font-normal text-fg-2">
                      {n}
                    </th>
                    <td className="px-5 py-3 text-right font-mono tnum text-fg">{m}</td>
                    <td className="px-5 py-3 text-right font-mono tnum text-fg">{m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </Reveal>
      </Section>

      <Section labelledBy="pricing-faq-title">
        <div className="mx-auto max-w-3xl">
          <SectionHeader id="pricing-faq-title" eyebrow="FAQ" title="Billing questions" />
          <Reveal>
            <FaqList items={PRICING_FAQ} />
          </Reveal>
        </div>
      </Section>

      <FinalCta />
    </PageShell>
  );
}
