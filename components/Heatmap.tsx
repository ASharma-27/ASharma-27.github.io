/** SVG heatmap for a G×G grid in [0,1]². Values are mapped to opacity of one colour. */
import type { Pt } from "@/lib/num/gp";

export function Heatmap({
  values,
  G,
  lo,
  hi,
  pts = [],
  highlight = [],
  color = "var(--accent)",
  label,
  diverging = false,
}: {
  values: ArrayLike<number>;
  G: number;
  lo: number;
  hi: number;
  pts?: Pt[];
  highlight?: Pt[];
  color?: string;
  label?: string;
  diverging?: boolean;
}) {
  const S = 300;
  const c = S / G;
  const cells = [];
  for (let i = 0; i < G * G; i++) {
    const t = Math.max(0, Math.min(1, (values[i] - lo) / (hi - lo)));
    const fill = diverging ? (t >= 0.5 ? color : "var(--plot-3)") : color;
    const op = diverging ? Math.abs(t - 0.5) * 1.8 : 0.03 + 0.92 * t;
    cells.push(<rect key={i} x={(i % G) * c} y={Math.floor(i / G) * c} width={c + 0.4} height={c + 0.4} fill={fill} opacity={op} />);
  }
  return (
    <svg viewBox={`0 0 ${S} ${S + (label ? 20 : 0)}`} className="w-full h-auto font-mono text-[10px]" role="img" aria-label={label ?? "heatmap"}>
      <rect width={S} height={S} fill="var(--bg)" />
      {cells}
      <rect width={S} height={S} fill="none" stroke="var(--line)" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0] * S} cy={p[1] * S} r={4} fill="var(--bg)" stroke="var(--fg)" strokeWidth={1.5} />
      ))}
      {highlight.map((p, i) => (
        <g key={`h${i}`}>
          <circle cx={p[0] * S} cy={p[1] * S} r={4.5} fill="var(--fg)" />
          <circle cx={p[0] * S} cy={p[1] * S} r={9} fill="none" stroke="var(--fg)" strokeWidth={1} />
        </g>
      ))}
      {label && (
        <text x={0} y={S + 14} fill="var(--muted)">
          {label}
        </text>
      )}
    </svg>
  );
}
