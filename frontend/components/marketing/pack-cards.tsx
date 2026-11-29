"use client";
import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { GlassCard } from "@/components/primitives/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PACKS, type Pack } from "@/lib/packs";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const inr = new Intl.NumberFormat("en-IN");

function PackCard({ pack, authed }: { pack: Pack; authed: boolean }) {
  const perMin = pack.priceInr / pack.credits;
  return (
    <GlassCard
      highlighted={pack.popular}
      glow={pack.popular}
      padding="none"
      className={cn("flex h-full flex-col p-6 sm:p-7", pack.popular && "border-ring/60")}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-[16px] tracking-[-0.02em] text-fg">{pack.name}</h3>
        {pack.popular && <Badge variant="accent">Most popular</Badge>}
      </div>
      <p className="mt-5 flex items-baseline gap-1.5">
        <span className="font-mono text-[40px] font-semibold leading-none tnum tracking-tight text-fg">{pack.credits}</span>
        <span className="text-[14px] text-fg-2">credits</span>
      </p>
      <p className="mt-3 text-[14px] leading-relaxed text-fg-2">{pack.blurb}</p>
      <ul className="mt-5 space-y-2 text-[13px] text-fg-2">
        <li className="flex items-center gap-2">
          <Check className="size-3.5 text-fg-3" /> <span className="font-mono tnum text-fg">{pack.credits}</span>&nbsp;interview minutes
        </li>
        <li className="flex items-center gap-2">
          <Check className="size-3.5 text-fg-3" /> Scorecard and analytics included
        </li>
      </ul>
      <div className="mt-auto pt-7">
        <p className="mb-3 text-[13px] text-fg-3">
          <span className="font-mono tnum text-fg">₹{inr.format(pack.priceInr)}</span>
          <span> placeholder price, about </span>
          <span className="font-mono tnum">₹{perMin.toFixed(1)}</span>
          <span>/min</span>
        </p>
        <Button asChild variant={pack.popular ? "primary" : "ghost"} className="w-full">
          <Link href={authed ? "/app/credits" : "/signup"}>{authed ? `Get ${pack.name}` : "Start free"}</Link>
        </Button>
      </div>
    </GlassCard>
  );
}

export function PackCards() {
  const { status } = useAuth();
  const authed = status === "authed";
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PACKS.map((p, i) => (
        <Reveal key={p.id} index={i} className="h-full">
          <PackCard pack={p} authed={authed} />
        </Reveal>
      ))}
    </div>
  );
}
