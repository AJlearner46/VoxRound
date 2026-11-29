import Link from "next/link";
import { cn, focusRing } from "@/lib/utils";

/** VoxRound wordmark: a looping ring (ask, answer, follow-up) + name. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="VoxRound home" className={cn("inline-flex items-center gap-2.5 rounded-control", focusRing, className)}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <defs>
          <linearGradient id="ml-logo" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#8E8E96" />
          </linearGradient>
        </defs>
        <circle
          cx="12"
          cy="12"
          r="8.5"
          stroke="url(#ml-logo)"
          strokeWidth="2"
          strokeDasharray="42 12"
          strokeLinecap="round"
          transform="rotate(-50 12 12)"
        />
        <circle cx="12" cy="12" r="3" fill="url(#ml-logo)" />
      </svg>
      <span className="text-[16px] font-semibold tracking-[-0.03em] text-fg">VoxRound</span>
    </Link>
  );
}
