// Deterministic pseudo-random specks (no Math.random: identical on server and client).
function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const rand = lcg(7);
const SPECKS = Array.from({ length: 16 }, () => ({
  x: rand() * 100,
  y: rand() * 100,
  o: 0.25 + rand() * 0.45,
}));

/** A handful of 1px specks drifting very slowly. Landing only; the global reduced-motion rule freezes it. */
export function StarSpecks() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1100px] overflow-hidden">
      <div className="animate-drift absolute -bottom-24 -left-24 -right-24 -top-24" style={{ animationDirection: "alternate" }}>
        {SPECKS.map((s, i) => (
          <span key={i} className="absolute size-px rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, opacity: s.o }} />
        ))}
      </div>
    </div>
  );
}
