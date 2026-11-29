"use client";

import { useMemo, useState } from "react";
import { Plot } from "./Plot";
import { interpolate, l2Error, maxError, sample, TEST_FUNCTIONS, type NodeFamily } from "@/lib/num/interp";

const FAMILIES: { id: NodeFamily; label: string }[] = [
  { id: "legendre", label: "Legendre zeros" },
  { id: "chebyshev", label: "Chebyshev points" },
  { id: "equispaced", label: "Equally spaced" },
];

const COLORS: Record<NodeFamily, string> = {
  legendre: "var(--accent)",
  chebyshev: "var(--plot-3)",
  equispaced: "var(--faint)",
};

export default function InterpPlayground() {
  const [fid, setFid] = useState("runge");
  const [family, setFamily] = useState<NodeFamily>("equispaced");
  const [n, setN] = useState(13);
  const tf = TEST_FUNCTIONS.find((t) => t.id === fid)!;

  const { xs, ys, p } = useMemo(() => interpolate(tf.f, family, n), [tf, family, n]);
  const fPts = useMemo(() => sample(tf.f, 500), [tf]);
  const pPts = useMemo(() => sample(p, 700), [p]);
  const l2 = useMemo(() => l2Error(tf.f, p), [tf, p]);
  const mx = useMemo(() => maxError(tf.f, p, 2001), [tf, p]);

  const yr = useMemo(() => {
    const v = fPts.map(([, y]) => y);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const pad = 0.35 * (hi - lo || 1);
    return [lo - pad, hi + pad] as [number, number];
  }, [fPts]);

  const curves = useMemo(() => {
    const ns = Array.from({ length: 30 }, (_, i) => 2 * i + 2);
    return FAMILIES.map((fam) => ({
      fam: fam.id,
      pts: ns.map((k) => [k, l2Error(tf.f, interpolate(tf.f, fam.id, k).p)] as [number, number]),
    }));
  }, [tf]);

  return (
    <div className="not-prose">
      <div className="grid gap-5 sm:grid-cols-3 text-sm">
        <label className="block">
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Function</span>
          <select
            value={fid}
            onChange={(e) => setFid(e.target.value)}
            className="mt-1.5 w-full rounded-[3px] border border-line bg-bg px-2.5 py-2"
          >
            {TEST_FUNCTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Nodes</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {FAMILIES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFamily(f.id)}
                aria-pressed={family === f.id}
                className={`rounded-[3px] border px-2.5 py-1.5 transition-colors ${
                  family === f.id ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">
            Nodes n = {n} &nbsp;·&nbsp; degree {n - 1}
          </span>
          <input type="range" min={2} max={60} value={n} onChange={(e) => setN(+e.target.value)} className="mt-3 w-full" />
        </label>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Plot
            ariaLabel="Function and interpolating polynomial"
            x={[-1, 1]}
            y={yr}
            height={330}
            series={[
              { points: fPts, color: "var(--plot-1)", width: 1.4, label: "f(x)" },
              { points: pPts, color: COLORS[family], width: 1.8, label: `interpolant, ${n} nodes` },
              { points: xs.map((x, i) => [x, ys[i]] as [number, number]), dots: true, dotR: 2.8, color: COLORS[family] },
            ]}
            xTicks={[-1, -0.5, 0, 0.5, 1]}
          />
          <div className="mt-1 h-3 relative" style={{ marginLeft: "8.125%", marginRight: "2.5%" }} aria-hidden>
            {xs.map((x) => (
              <span key={x} className="absolute top-0 h-3 w-px" style={{ left: `${((x + 1) / 2) * 100}%`, background: COLORS[family] }} />
            ))}
          </div>
        </div>
        <div>
          <Plot
            ariaLabel="L2 error against number of nodes"
            x={[2, 60]}
            y={[1e-16, 1e6]}
            logY
            height={330}
            xTicks={[2, 20, 40, 60]}
            yTicks={[1e-15, 1e-10, 1e-5, 1, 1e5]}
            xLabel="n (nodes)"
            yLabel="L² error"
            series={[
              ...curves.map((c) => ({
                points: c.pts,
                color: COLORS[c.fam],
                width: c.fam === family ? 2 : 1.2,
                opacity: c.fam === family ? 1 : 0.55,
                label: FAMILIES.find((f) => f.id === c.fam)!.label,
              })),
              { points: [[n, l2] as [number, number]], dots: true, dotR: 4, color: COLORS[family] },
            ]}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-line pt-4 text-sm">
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">L² error</div>
          <div className="mt-1 font-mono">{l2.toExponential(3)}</div>
        </div>
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Max error</div>
          <div className="mt-1 font-mono">{mx.toExponential(3)}</div>
        </div>
        <div className="col-span-2 text-muted leading-snug">{tf.note}</div>
      </div>
    </div>
  );
}
