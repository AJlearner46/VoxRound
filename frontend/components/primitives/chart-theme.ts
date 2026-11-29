/**
 * Recharts theming. Recharts needs literal colours (not Tailwind classes), so tokens are mirrored here.
 * Score ramp is silver → violet; reserve red for true errors.
 */
export const chart = {
  grid: "rgba(255,255,255,0.06)",
  axis: "#85858F",
  silver: "#A1A1AA",
  violet: "#8B5CF6",
  violetSoft: "rgba(139,92,246,0.22)",
  teal: "#5EEAD4",
  text: "#EDEDEF",
  tick: { fill: "#85858F", fontSize: 12, fontFamily: "var(--font-geist-mono)" },
  tooltip: {
    contentStyle: {
      background: "rgba(11,11,13,0.95)",
      border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: 10,
      boxShadow: "0 20px 56px -12px rgba(0,0,0,0.8)",
      fontSize: 12,
      padding: "8px 12px",
    },
    labelStyle: { color: "#A1A1AA", marginBottom: 4 },
    itemStyle: { color: "#EDEDEF", fontFamily: "var(--font-geist-mono)" },
    cursor: { stroke: "rgba(255,255,255,0.15)" },
  },
} as const;
