"use client";

import { useMemo, useState } from "react";
import { orbitPosition, sweptArea } from "@/lib/num/physics";

export default function KeplerDemo() {
  const [e, setE] = useState(0.6);
  const [k, setK] = useState(8);
  const W = 520;
  const H = 320;
  const a = 180;
  const cx = W / 2 + a * e * 0.5;
  const cy = H / 2;
  const toS = ([x, y]: [number, number]) => [cx + a * x, cy - a * y] as const;
  const ring = useMemo(() => Array.from({ length: 300 }, (_, i) => toS(orbitPosition(i / 299, e))), [e]); // eslint-disable-line react-hooks/exhaustive-deps
  const wedges = useMemo(
    () =>
      Array.from({ length: k }, (_, j) => {
        const t0 = j / k;
        const t1 = t0 + 1 / (3 * k);
        const ps = Array.from({ length: 24 }, (_, i) => toS(orbitPosition(t0 + ((t1 - t0) * i) / 23, e)));
        return { d: `M${cx},${cy} ` + ps.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(" ") + " Z", area: sweptArea(t0, t1, e, 400) };
      }),
    [e, k], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const areas = wedges.map((w) => w.area);
  const spread = (Math.max(...areas) - Math.min(...areas)) / Math.max(...areas);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto font-mono text-[10px]" role="img" aria-label="Kepler orbit">
        <path d={"M" + ring.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} fill="none" stroke="var(--faint)" />
        {wedges.map((w, i) => (
          <path key={i} d={w.d} fill="var(--accent)" opacity={0.22} stroke="var(--accent)" strokeWidth={0.8} />
        ))}
        <circle cx={cx} cy={cy} r={6} fill="var(--plot-3)" />
        <text x={cx + 9} y={cy - 8} fill="var(--muted)">Sun (focus)</text>
      </svg>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 text-sm">
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Eccentricity e = {e.toFixed(2)}</span>
          <input type="range" min={0} max={0.9} step={0.01} value={e} onChange={(ev) => setE(+ev.target.value)} className="mt-2 w-full" />
        </label>
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Time intervals shown: {k}</span>
          <input type="range" min={2} max={16} value={k} onChange={(ev) => setK(+ev.target.value)} className="mt-2 w-full" />
        </label>
      </div>
      <p className="mt-3 text-sm text-muted">
        Each shaded wedge spans the same time, 1/{3 * k} of a period. Computed areas differ by at most{" "}
        <span className="font-mono">{(100 * spread).toExponential(1)}%</span>.
      </p>
    </div>
  );
}
