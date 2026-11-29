/**
 * Fixed full-screen SVG noise at ~3.5%: what makes dark UIs feel premium instead of flat.
 * Pure CSS (inline data-URI SVG), pointer-events none, sits above content but below modals' backdrop interaction.
 */
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function GrainOverlay({ opacity = 0.035 }: { opacity?: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] mix-blend-overlay"
      style={{ backgroundImage: NOISE, backgroundSize: "220px 220px", opacity }}
    />
  );
}
