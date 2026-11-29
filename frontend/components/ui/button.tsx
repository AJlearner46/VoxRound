"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn, focusRing } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap",
    "rounded-control text-[14px] font-medium tracking-[-0.01em]",
    "transition-[background-color,border-color,box-shadow,color,transform] duration-200 ease-soft",
    "active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
    focusRing,
  ],
  {
    variants: {
      variant: {
        /** Plum fill, lighter 1px top edge, soft glow on hover. */
        primary: [
          "bg-accent text-white border border-white/[0.08] [border-top-color:rgba(255,255,255,0.28)]",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.4)]",
          "hover:bg-accent-hover hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_0_1px_rgba(139,92,246,0.35),0_0_32px_-4px_var(--accent-glow)]",
          "active:bg-accent",
        ],
        /** Silver fill, dark text: nav-level "Get started". */
        secondary: [
          "text-[#0B0B0D] border border-white/70",
          "bg-[linear-gradient(180deg,#FFFFFF_0%,#D4D4D8_100%)]",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(0,0,0,0.4)]",
          "hover:bg-[linear-gradient(180deg,#FFFFFF_0%,#E4E4E7_100%)] hover:shadow-[inset_0_1px_0_#fff,0_0_28px_-6px_rgba(255,255,255,0.35)]",
        ],
        /** Transparent; border lightens on hover. */
        ghost: [
          "text-fg border border-border-strong bg-transparent",
          "hover:bg-white/[0.04] hover:border-white/25",
          "active:bg-white/[0.07]",
        ],
        /** Borderless, for toolbars and dense UI. */
        subtle: ["text-fg-2 bg-transparent border border-transparent", "hover:bg-white/[0.05] hover:text-fg", "active:bg-white/[0.08]"],
        /** Destructive: End interview, delete. Muted red, never neon. */
        danger: [
          "text-danger border border-danger/30 bg-danger/10",
          "hover:bg-danger/15 hover:border-danger/50",
          "active:bg-danger/20",
        ],
        link: "h-auto px-0 text-fg underline decoration-border-strong underline-offset-4 hover:decoration-fg",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-10 px-4",
        lg: "h-11 px-5 text-[15px]",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading && <Loader2 className="animate-spin" aria-hidden />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
