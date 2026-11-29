import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/marketing/reveal";
import { Section, SectionHeader } from "@/components/marketing/section";
import { PackCards } from "@/components/marketing/pack-cards";
import { CREDIT_RULE } from "@/lib/packs";

export function PricingTeaser() {
  return (
    <Section id="pricing" labelledBy="pricing-title">
      <SectionHeader
        id="pricing-title"
        eyebrow="Pricing"
        title="Pay for the minutes you practice"
        description={CREDIT_RULE}
      />
      <PackCards />
      <Reveal>
        <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-[13px] text-fg-3">Prices are placeholders until payments are connected.</p>
          <Button asChild variant="ghost">
            <Link href="/pricing">
              See full pricing
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </Reveal>
    </Section>
  );
}
