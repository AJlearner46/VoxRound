"use client";
import * as React from "react";
import { Check } from "lucide-react";
import { GlassCard } from "@/components/primitives/glass-card";
import { MonoNumber } from "@/components/primitives/mono-number";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PACKS, type Pack } from "@/lib/packs";

export function PackGrid({ onBuy }: { onBuy: (p: Pack) => void }) {
  return (
    <section aria-labelledby="packs-h" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <h2 id="packs-h" className="text-[16px] font-semibold tracking-[-0.02em]">
          Credit packs
        </h2>
        <span className="text-[12px] text-fg-3">Prices are placeholders until checkout opens.</span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PACKS.map((p) => (
          <GlassCard key={p.id} highlighted={p.popular} className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold tracking-[-0.02em]">{p.name}</h3>
              {p.popular && <Badge variant="accent">Most popular</Badge>}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-1.5">
                <MonoNumber value={p.credits} className="text-[36px] font-medium leading-none tracking-[-0.04em] text-fg" />
                <span className="text-[13px] text-fg-3">credits</span>
              </div>
              <MonoNumber value={p.priceInr} prefix="₹" className="text-[14px] text-fg-2" />
            </div>
            <p className="text-[13px] leading-relaxed text-fg-2">{p.blurb}</p>
            <ul className="flex flex-col gap-1.5 text-[13px] text-fg-2">
              <li className="flex items-center gap-2">
                <Check className="size-3.5 text-fg-3" aria-hidden />
                <span className="font-mono tnum">{p.credits}</span>&nbsp;interview minutes
              </li>
              <li className="flex items-center gap-2">
                <Check className="size-3.5 text-fg-3" aria-hidden />
                Full scorecard every session
              </li>
            </ul>
            <Button variant={p.popular ? "primary" : "ghost"} className="mt-auto" onClick={() => onBuy(p)} aria-label={`Buy ${p.name} pack`}>
              Buy
            </Button>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}
