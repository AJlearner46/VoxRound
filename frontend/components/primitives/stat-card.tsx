import * as React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MonoNumber } from "./mono-number";
import { Sparkline } from "./sparkline";

export interface StatCardProps {
  label: string;
  value: number | string;
  prefix?: string;
  suffix?: string;
  format?: Intl.NumberFormatOptions;
  /** Signed change; positive reads as good unless `invertDelta`. */
  delta?: number;
  deltaSuffix?: string;
  invertDelta?: boolean;
  hint?: string;
  icon?: React.ReactNode;
  trend?: number[];
  countUp?: boolean;
  loading?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  prefix,
  suffix,
  format,
  delta,
  deltaSuffix = "",
  invertDelta,
  hint,
  icon,
  trend,
  countUp,
  loading,
  className,
}: StatCardProps) {
  if (loading) {
    return (
      <Card className={cn("flex flex-col gap-4 p-5", className)} aria-busy="true">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-3 w-20" />
      </Card>
    );
  }
  const good = delta === undefined ? undefined : invertDelta ? delta < 0 : delta > 0;
  return (
    <Card className={cn("flex flex-col gap-3 p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-fg-2">{label}</span>
        {icon && <span className="text-fg-3 [&_svg]:size-4">{icon}</span>}
      </div>
      <div className="flex items-end justify-between gap-3">
        <MonoNumber
          value={value}
          prefix={prefix}
          suffix={suffix}
          suffixClassName="ml-0.5 text-[0.42em] tracking-normal text-fg-3"
          format={format}
          countUp={countUp}
          className="text-[32px] font-medium leading-none tracking-[-0.04em] text-fg"
        />
        {trend && <Sparkline data={trend} width={84} height={32} className="mb-0.5 shrink-0" />}
      </div>
      {(delta !== undefined || hint) && (
        <div className="flex items-center gap-2 text-[12px] text-fg-3">
          {delta !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-mono tnum font-medium",
                delta === 0 ? "text-fg-2" : good ? "text-success" : "text-danger",
              )}
            >
              {delta > 0 ? <ArrowUpRight className="size-3.5" /> : delta < 0 ? <ArrowDownRight className="size-3.5" /> : null}
              {Math.abs(delta)}
              {deltaSuffix}
            </span>
          )}
          {hint && <span>{hint}</span>}
        </div>
      )}
    </Card>
  );
}
