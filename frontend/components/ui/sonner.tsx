"use client";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Sonner themed to the graphite tokens. Call `toast()` from "sonner" anywhere. */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      gap={10}
      toastOptions={{
        unstyled: false,
        classNames: {
          toast:
            "!rounded-card !border !border-border-strong !bg-elevated/95 !text-fg !shadow-pop !backdrop-blur-xl !font-sans !text-[14px] !gap-3",
          title: "!font-medium !tracking-[-0.01em]",
          description: "!text-fg-2 !text-[13px]",
          actionButton: "!bg-accent !text-white !rounded-[8px] !font-medium",
          cancelButton: "!bg-surface-3 !text-fg-2 !rounded-[8px]",
          icon: "!text-fg-2",
        },
      }}
      {...props}
    />
  );
}
