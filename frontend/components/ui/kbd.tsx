import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] border border-border-strong bg-surface-2 px-1.5 font-mono text-[11px] font-medium text-fg-2 shadow-[inset_0_-1px_0_rgba(0,0,0,0.5)]",
        className,
      )}
      {...props}
    />
  );
}
