import Link from "next/link";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-6">
      <GlowBackdrop size={720} intensity={0.5} />
      <div className="flex flex-col items-center gap-8 text-center">
        <div className="opacity-60"><VoiceOrb state="idle" size={120} label="" /></div>
        <div className="flex flex-col gap-3">
          <p className="font-mono text-[13px] text-fg-3">404</p>
          <SilverHeading as="h1" size="title">This page wandered off</SilverHeading>
          <p className="max-w-sm text-[14px] text-fg-2">The link may be broken, or the page may have moved. Let&apos;s get you back on track.</p>
        </div>
        <div className="flex gap-3">
          <Button asChild><Link href="/app">Go to dashboard</Link></Button>
          <Button asChild variant="ghost"><Link href="/">Home</Link></Button>
        </div>
      </div>
    </main>
  );
}
