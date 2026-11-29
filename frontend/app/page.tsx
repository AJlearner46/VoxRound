import type { Metadata } from "next";
import { MarketingNavbar } from "@/components/marketing/navbar";
import { MarketingFooter } from "@/components/marketing/footer";
import { Hero } from "@/components/landing/hero";
import { StarSpecks } from "@/components/landing/star-specks";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Bento } from "@/components/landing/bento";
import { ProductPreview } from "@/components/landing/product-preview";
import { Pipeline } from "@/components/landing/pipeline";
import { PricingTeaser } from "@/components/landing/pricing-teaser";
import { FaqSection } from "@/components/landing/faq-section";
import { FinalCta } from "@/components/landing/final-cta";

export const metadata: Metadata = {
  title: "VoxRound: practice interviews with a voice AI",
  description: "A voice AI interviewer that listens, follows up, and tells you exactly where you lost the room.",
};

export default function LandingPage() {
  return (
    <>
      <MarketingNavbar />
      <main id="main" className="relative overflow-x-clip">
        <StarSpecks />
        <Hero />
        <HowItWorks />
        <Bento />
        <ProductPreview />
        <Pipeline />
        <PricingTeaser />
        <FaqSection />
        <FinalCta />
      </main>
      <MarketingFooter />
    </>
  );
}
