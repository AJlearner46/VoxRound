import * as React from "react";
import { cn } from "@/lib/utils";
import { SilverHeading } from "./silver-heading";

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  /** Small label above the title: breadcrumb or section name. */
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow && <div className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-3">{eyebrow}</div>}
        <SilverHeading as="h1" size="title">
          {title}
        </SilverHeading>
        {description && <p className="max-w-xl text-[14px] leading-relaxed text-fg-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
