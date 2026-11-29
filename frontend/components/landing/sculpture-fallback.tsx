import { cn } from "@/lib/utils";

const RIBS = Array.from({ length: 40 }, (_, i) => i);

/**
 * Static graphite "ribbed ring": 40 rotated ellipses plus layered gradients.
 * Shown on mobile, under reduced motion, without WebGL, and while the 3D scene loads.
 */
export function SculptureFallback({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("absolute inset-0", className)}>
      <div
        className="absolute inset-[8%] rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(139,92,246,0.16) 0%, rgba(139,92,246,0.05) 40%, transparent 68%)",
        }}
      />
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="rib" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E4E4EA" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="#52525C" stopOpacity="0.75" />
            <stop offset="1" stopColor="#15151A" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <g transform="translate(200 200)">
          {RIBS.map((i) => (
            <ellipse
              key={i}
              rx="150"
              ry="58"
              fill="none"
              stroke="url(#rib)"
              strokeWidth="2.2"
              transform={`rotate(${i * 4.5 - 20}) rotate(${i * 4.5})`}
              opacity={0.35 + 0.65 * Math.abs(Math.sin((i / RIBS.length) * Math.PI))}
            />
          ))}
        </g>
      </svg>
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(circle at 50% 50%, transparent 55%, var(--bg) 100%)" }}
      />
    </div>
  );
}
