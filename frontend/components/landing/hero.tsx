"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/marketing/reveal";
import { Container } from "@/components/marketing/section";
import { useCta } from "@/components/marketing/use-cta";
import { TypingHeadline } from "./typing-headline";
import { HeroVisual } from "./hero-visual";

const POINTS = ["Sub-second voice responses", "Adaptive follow-up questions", "Detailed scorecard after every session"];

export function Hero() {
  const { startHref, startLabel } = useCta();

  const scrollToPreview = (e: React.MouseEvent) => {
    const el = document.getElementById("product-preview");
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <section aria-label="Introduction" className="relative pb-24 pt-32 md:pb-32 md:pt-40">
      <Container className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        <div>
          <TypingHeadline />
          <Reveal index={1}>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-fg-2">
              A voice AI interviewer that listens, follows up, and tells you exactly where you lost the room.
            </p>
          </Reveal>
          <Reveal index={2}>
            <ul className="mt-7 space-y-3">
              {POINTS.map((p) => (
                <li key={p} className="flex items-center gap-3 text-[14px] text-fg">
                  <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border border-border-strong bg-white/[0.04]">
                    <Check className="size-3 text-fg-2" strokeWidth={2.5} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal index={3}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={startHref}>
                  {startLabel}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg">
                <a href="#product-preview" onClick={scrollToPreview}>
                  <Play />
                  Watch a 60s demo
                </a>
              </Button>
            </div>
          </Reveal>
        </div>
        <HeroVisual />
      </Container>
    </section>
  );
}
