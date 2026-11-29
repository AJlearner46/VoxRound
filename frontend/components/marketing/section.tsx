import * as React from "react";
import { cn } from "@/lib/utils";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { Reveal } from "./reveal";

export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 md:px-8", className)} {...props} />;
}

export function Section({
  id,
  className,
  children,
  labelledBy,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
  labelledBy?: string;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("relative scroll-mt-24 py-24 md:py-32", className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function SectionHeader({
  id,
  eyebrow,
  title,
  description,
  align = "left",
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn("mb-12 max-w-2xl md:mb-16", align === "center" && "mx-auto text-center")}>
      <Reveal>
        <p className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-fg-3">{eyebrow}</p>
      </Reveal>
      <Reveal index={1}>
        <SilverHeading as="h2" size="display" id={id}>
          {title}
        </SilverHeading>
      </Reveal>
      {description && (
        <Reveal index={2}>
          <p className="mt-5 text-[16px] leading-relaxed text-fg-2">{description}</p>
        </Reveal>
      )}
    </div>
  );
}
