"use client";

import { useMemo, useState } from "react";
import { armGeometry, relativeLengths, type V } from "@/lib/num/arm";
import { Plot } from "./Plot";

const HEADS = [
  { k: "long", label: "long head", color: "var(--accent)" },
  { k: "lateral", label: "lateral head", color: "var(--plot-3)" },
  { k: "medial", label: "medial head", color: "var(--faint)" },
] as const;

export default function ArmSketch() {
  const [sh, setSh] = useState(0);
  const [el, setEl] = useState(90);
  const g = useMemo(() => armGeometry(sh, el), [sh, el]);
  const rel = useMemo(() => relativeLengths(sh, el), [sh, el]);
  const curves = useMemo(
    () =>
      HEADS.map((h) => ({
        points: Array.from({ length: 61 }, (_, i) => [i * 3, relativeLengths(i * 3, el)[h.k]] as [number, number]),
        color: h.color,
        label: h.label,
        width: h.k === "long" ? 2 : 1.4,
      })),
    [el],
  );

  const S = 600; // px per metre
  const c: V = [210, 190];
  const P = (v: V) => [c[0] + v[0] * S, c[1] - v[1] * S] as const;
  const seg = (a: V, b: V, w: number, col = "var(--fg)") => {
    const [x1, y1] = P(a);
    const [x2, y2] = P(b);
    return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={w} strokeLinecap="round" />;
  };

  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-2">
        <svg viewBox="0 0 420 400" className="w-full h-auto font-mono text-[10px]" role="img" aria-label="Arm sketch">
          <path d={`M${P([-0.06, 0.05]).join(",")} L${P([-0.03, -0.09]).join(",")} L${P([0.0, 0.02]).join(",")} Z`} fill="var(--panel)" stroke="var(--line)" />
          <text x={P([-0.13, 0.07])[0]} y={P([-0.13, 0.07])[1]} fill="var(--faint)">scapula</text>
          {seg(g.shoulder, g.elbow, 9)}
          {seg(g.elbow, g.wrist, 6)}
          <circle cx={P(g.shoulder)[0]} cy={P(g.shoulder)[1]} r={9} fill="var(--bg)" stroke="var(--fg)" strokeWidth={2} />
          <circle cx={P(g.elbow)[0]} cy={P(g.elbow)[1]} r={5} fill="var(--bg)" stroke="var(--fg)" strokeWidth={2} />
          {HEADS.map((h) => (
            <g key={h.k}>
              {seg(g.origins[h.k], g.insertion, h.k === "long" ? 3 : 2, h.color)}
              <circle cx={P(g.origins[h.k])[0]} cy={P(g.origins[h.k])[1]} r={3} fill={h.color} />
            </g>
          ))}
          <circle cx={P(g.insertion)[0]} cy={P(g.insertion)[1]} r={3} fill="var(--fg)" />
          <text x={10} y={392} fill="var(--faint)">geometric sketch · assumed dimensions · not OpenSim output</text>
        </svg>
        <div>
          <Plot
            ariaLabel="Relative muscle length vs shoulder flexion"
            x={[0, 180]}
            y={[0.85, 1.4]}
            height={300}
            xTicks={[0, 45, 90, 135, 180]}
            xLabel={`shoulder flexion (°), elbow at ${el}°`}
            yLabel="length / length at rest"
            series={[...curves, { points: [[sh, rel.long]], dots: true, color: "var(--accent)", dotR: 4 }]}
          />
          <div className="mt-4 grid grid-cols-3 gap-3 text-sm border-t border-line pt-3">
            {HEADS.map((h) => (
              <div key={h.k}>
                <div className="font-mono text-[0.66rem] uppercase tracking-[0.1em]" style={{ color: h.color }}>{h.label}</div>
                <div className="mt-1 font-mono">{rel[h.k].toFixed(3)}×</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 text-sm">
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Shoulder flexion {sh}°</span>
          <input type="range" min={0} max={180} value={sh} onChange={(e) => setSh(+e.target.value)} className="mt-2 w-full" />
        </label>
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Elbow flexion {el}°</span>
          <input type="range" min={0} max={145} value={el} onChange={(e) => setEl(+e.target.value)} className="mt-2 w-full" />
        </label>
      </div>
    </div>
  );
}
