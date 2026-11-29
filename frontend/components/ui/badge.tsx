import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-5 whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "border-border-strong bg-white/[0.04] text-fg-2",
        accent: "border-ring/30 bg-accent/20 text-[#C9B6E8]",
        success: "border-success/25 bg-success/10 text-success",
        warning: "border-warning/25 bg-warning/10 text-warning",
        danger: "border-danger/25 bg-danger/10 text-danger",
        info: "border-info/25 bg-info/10 text-info",
        outline: "border-border-strong bg-transparent text-fg-2",
      },
      mono: { true: "font-mono tnum tracking-tight", false: "" },
    },
    defaultVariants: { variant: "neutral", mono: false },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  /** Render a small status dot before the label. */
  dot?: boolean;
}

export function Badge({ className, variant, mono, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, mono }), className)} {...props}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
