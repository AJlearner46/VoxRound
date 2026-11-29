"use client";
import * as React from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { chart } from "@/components/primitives/chart-theme";
import type { Point } from "./utils";

/** Score over time (0-100). Lazy-loaded via next/dynamic from the History page. */
export default function ProgressChart({ points, name }: { points: Point[]; name: string }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <div className="h-[220px] w-full" role="img" aria-label={`${name} score over time, ${points.length} interviews`}>
      <ResponsiveContainer>
        <AreaChart data={points} margin={{ left: -16, right: 8, top: 8 }}>
          <defs>
            <linearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#8B5CF6" stopOpacity={0.28} />
              <stop offset="1" stopColor="#8B5CF6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={chart.grid} vertical={false} />
          <XAxis dataKey="label" tick={chart.tick} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={chart.tick} axisLine={false} tickLine={false} />
          <RTooltip {...chart.tooltip} formatter={(v) => [`${v}`, name]} />
          <Area
            type="monotone"
            dataKey="score"
            stroke={chart.silver}
            strokeWidth={1.75}
            fill={`url(#${id}f)`}
            dot={{ r: 2.5, fill: chart.silver, strokeWidth: 0 }}
            isAnimationActive={false}
            activeDot={{ r: 4, fill: chart.text, stroke: chart.violet, strokeWidth: 3 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
