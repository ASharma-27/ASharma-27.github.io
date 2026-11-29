/**
 * Minimal, dependency-free SVG line/scatter plot. Pure function of its props,
 * so it renders identically at build time (server) and in the browser.
 */

export type Series = {
  points: [number, number][];
  color?: string;
  width?: number;
  dash?: string;
  label?: string;
  dots?: boolean;
  dotR?: number;
  opacity?: number;
};

type Props = {
  series: Series[];
  x: [number, number];
  y: [number, number];
  logY?: boolean;
  width?: number;
  height?: number;
  xTicks?: number[];
  yTicks?: number[];
  xLabel?: string;
  yLabel?: string;
  ariaLabel: string;
  legend?: boolean;
  hlines?: { y: number; label?: string }[];
  bands?: { x0: number; x1: number }[];
};

const fmt = (v: number, log: boolean) => {
  if (log) {
    const e = Math.round(Math.log10(v));
    if (v >= 0.01 && v < 10000) return String(Math.round(v * 1000) / 1000);
    return `1e${e}`;
  }
  if (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0)) return v.toExponential(0);
  return String(Math.round(v * 1000) / 1000);
};

export function Plot({
  series,
  x,
  y,
  logY = false,
  width = 640,
  height = 340,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  ariaLabel,
  legend = true,
  hlines = [],
  bands = [],
}: Props) {
  const m = { l: 52, r: 16, t: 14, b: xLabel ? 44 : 30 };
  const W = width - m.l - m.r;
  const H = height - m.t - m.b;
  const ty = (v: number) => (logY ? Math.log10(Math.max(v, 1e-300)) : v);
  const y0 = ty(y[0]);
  const y1 = ty(y[1]);
  const sx = (v: number) => m.l + ((v - x[0]) / (x[1] - x[0])) * W;
  const sy = (v: number) => m.t + H - ((ty(v) - y0) / (y1 - y0)) * H;
  const clampY = (v: number) => Math.min(m.t + H + 40, Math.max(m.t - 40, sy(v)));

  const xt = xTicks ?? Array.from({ length: 5 }, (_, i) => x[0] + ((x[1] - x[0]) * i) / 4);
  const yt =
    yTicks ??
    (logY
      ? Array.from({ length: Math.floor(y1) - Math.ceil(y0) + 1 }, (_, i) => Math.pow(10, Math.ceil(y0) + i)).filter(
          (_, i, a) => a.length <= 7 || i % 2 === 0,
        )
      : Array.from({ length: 5 }, (_, i) => y[0] + ((y[1] - y[0]) * i) / 4));

  const clipId = `clip-${ariaLabel.replace(/[^a-z0-9]/gi, "").slice(0, 24)}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className="w-full h-auto font-mono text-[10.5px]">
      <defs>
        <clipPath id={clipId}>
          <rect x={m.l} y={m.t} width={W} height={H} />
        </clipPath>
      </defs>
      {bands.map((b, i) => (
        <rect key={i} x={sx(b.x0)} y={m.t} width={sx(b.x1) - sx(b.x0)} height={H} fill="var(--panel)" />
      ))}
      {yt.map((v) => (
        <g key={`y${v}`}>
          <line x1={m.l} x2={m.l + W} y1={sy(v)} y2={sy(v)} stroke="var(--line)" strokeWidth={1} />
          <text x={m.l - 8} y={sy(v)} dy="0.32em" textAnchor="end" fill="var(--faint)">
            {fmt(v, logY)}
          </text>
        </g>
      ))}
      {xt.map((v) => (
        <text key={`x${v}`} x={sx(v)} y={m.t + H + 16} textAnchor="middle" fill="var(--faint)">
          {fmt(v, false)}
        </text>
      ))}
      <line x1={m.l} x2={m.l + W} y1={m.t + H} y2={m.t + H} stroke="var(--faint)" strokeWidth={1} />
      {hlines.map((h, i) => (
        <g key={i}>
          <line x1={m.l} x2={m.l + W} y1={sy(h.y)} y2={sy(h.y)} stroke="var(--faint)" strokeDasharray="3 3" />
          {h.label && (
            <text x={m.l + W - 4} y={sy(h.y) - 5} textAnchor="end" fill="var(--faint)">
              {h.label}
            </text>
          )}
        </g>
      ))}
      <g clipPath={`url(#${clipId})`}>
        {series.map((s, i) => {
          const pts = s.points.filter(([, v]) => Number.isFinite(v) && (!logY || v > 0));
          return (
            <g key={i} opacity={s.opacity ?? 1}>
              {!s.dots && (
                <polyline
                  fill="none"
                  stroke={s.color ?? "var(--plot-1)"}
                  strokeWidth={s.width ?? 1.6}
                  strokeDasharray={s.dash}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pts.map(([a, b]) => `${sx(a).toFixed(2)},${clampY(b).toFixed(2)}`).join(" ")}
                />
              )}
              {s.dots &&
                pts.map(([a, b], j) => (
                  <circle key={j} cx={sx(a)} cy={sy(b)} r={s.dotR ?? 3} fill={s.color ?? "var(--plot-1)"} />
                ))}
            </g>
          );
        })}
      </g>
      {xLabel && (
        <text x={m.l + W / 2} y={height - 6} textAnchor="middle" fill="var(--muted)">
          {xLabel}
        </text>
      )}
      {yLabel && (
        <text x={12} y={m.t + H / 2} transform={`rotate(-90 12 ${m.t + H / 2})`} textAnchor="middle" fill="var(--muted)">
          {yLabel}
        </text>
      )}
      {legend && series.some((s) => s.label) && (
        <g transform={`translate(${m.l + 10}, ${m.t + 8})`}>
          {series
            .filter((s) => s.label)
            .map((s, i) => (
              <g key={i} transform={`translate(0, ${i * 16})`}>
                {s.dots ? (
                  <circle cx={8} cy={0} r={3} fill={s.color ?? "var(--plot-1)"} />
                ) : (
                  <line x1={0} x2={16} y1={0} y2={0} stroke={s.color ?? "var(--plot-1)"} strokeWidth={2} strokeDasharray={s.dash} />
                )}
                <text x={22} y={0} dy="0.32em" fill="var(--muted)">
                  {s.label}
                </text>
              </g>
            ))}
        </g>
      )}
    </svg>
  );
}
