import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const heading = cva("text-silver font-semibold tracking-[-0.03em] pb-[0.08em]", {
  variants: {
    size: {
      hero: "text-[clamp(2.5rem,6vw,4rem)] leading-[1.02]",
      display: "text-[clamp(2.25rem,5vw,3rem)] leading-[1.05]",
      title: "text-[clamp(1.75rem,3.5vw,2.25rem)] leading-[1.1]",
      section: "text-section leading-[1.2]",
    },
  },
  defaultVariants: { size: "title" },
});

export interface SilverHeadingProps extends React.HTMLAttributes<HTMLHeadingElement>, VariantProps<typeof heading> {
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
}

/** Silver-gradient display heading. Big headings only: never body copy. */
export function SilverHeading({ as: Tag = "h2", size, className, ...props }: SilverHeadingProps) {
  return <Tag className={cn(heading({ size }), className)} {...props} />;
}
