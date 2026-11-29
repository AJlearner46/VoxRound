import { cn } from "@/lib/utils";

/** Shimmering graphite placeholder. Use instead of spinners on pages. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("shimmer rounded-control", className)} {...props} />;
}
