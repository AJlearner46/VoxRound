"use client";
import * as React from "react";

const SEGMENTS = 28;

/** Segmented level meter. Reads `levelRef` in its own rAF loop and writes DOM styles directly. */
export function MicMeter({ levelRef, active }: { levelRef: React.RefObject<number>; active: boolean }) {
  const wrap = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const nodes = Array.from(wrap.current?.children ?? []) as HTMLElement[];
    if (!active) {
      nodes.forEach((n) => (n.style.opacity = "0.18"));
      return;
    }
    let id = 0;
    const tick = () => {
      const lit = Math.round((levelRef.current ?? 0) * SEGMENTS);
      for (let i = 0; i < nodes.length; i++) nodes[i].style.opacity = i < lit ? "1" : "0.18";
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [levelRef, active]);

  return (
    <div ref={wrap} role="presentation" aria-hidden className="flex h-8 items-end gap-[3px]">
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span
          key={i}
          className="w-full rounded-[2px] bg-fg-2 transition-opacity duration-75"
          style={{ height: `${28 + (i / SEGMENTS) * 72}%`, opacity: 0.18 }}
        />
      ))}
    </div>
  );
}
