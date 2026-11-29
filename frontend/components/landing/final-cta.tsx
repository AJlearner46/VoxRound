"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/primitives/glass-card";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { Reveal } from "@/components/marketing/reveal";
import { Section } from "@/components/marketing/section";
import { useCta } from "@/components/marketing/use-cta";
import { FREE_CREDITS } from "@/lib/config";

export function FinalCta() {
  const { authed, startHref, startLabel } = useCta();
  return (
    <Section labelledBy="cta-title" className="pb-28 md:pb-40">
      <Reveal>
        <GlassCard radius="panel" padding="none" className="relative overflow-hidden px-6 py-16 text-center sm:px-12 md:py-20">
          <GlowBackdrop position="center" size={720} intensity={0.7} className="!-z-0" />
          <div className="relative mx-auto flex max-w-xl flex-col items-center">
            <VoiceOrb state="idle" size={112} />
            <SilverHeading as="h2" size="display" id="cta-title" className="mt-10">
              Your next interview is a practice run away
            </SilverHeading>
            <p className="mt-4 text-[16px] leading-relaxed text-fg-2">
              {authed ? "Pick a role and start talking." : `Start with ${FREE_CREDITS} free credits. No card needed to try it.`}
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link href={startHref}>
                {startLabel}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </GlassCard>
      </Reveal>
    </Section>
  );
}
