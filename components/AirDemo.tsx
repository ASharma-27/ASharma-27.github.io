"use client";

import { useMemo, useState } from "react";
import { Plot } from "./Plot";
import { evaluate, reconstruct, sampleTimes, type Method } from "@/lib/num/air";

const METHODS: { id: Method; label: string }[] = [
  { id: "linear", label: "Piecewise linear" },
  { id: "poly-equispaced", label: "One polynomial, regular samples" },
  { id: "poly-chebyshev", label: "One polynomial, Chebyshev-spaced samples" },
];
const THRESH = 25;

export default function AirDemo({ series }: { series: number[] }) {
  const [every, setEvery] = useState(6);
  const [method, setMethod] = useState<Method>("linear");
  const H = series.length;
  const n = Math.floor((H - 1) / every) + 1;
  const times = useMemo(() => sampleTimes(n, H, method), [n, H, method]);
  const recon = useMemo(() => reconstruct(series, times, method), [series, times, method]);
  const ev = useMemo(() => evaluate(series, recon, times, THRESH), [series, recon, times]);

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-2 text-sm">
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">
            {method === "poly-chebyshev" ? `${times.length} samples (≈ one per ${every} h on average)` : `One sample every ${every} h (${times.length} samples)`}
          </span>
          <input type="range" min={1} max={12} value={every} onChange={(e) => setEvery(+e.target.value)} className="mt-2 w-full" />
        </label>
        <fieldset>
          <legend className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Reconstruction</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={method === m.id}
                onClick={() => setMethod(m.id)}
                className={`rounded-[3px] border px-2.5 py-1.5 ${method === m.id ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-6">
        <Plot
          ariaLabel="Hourly PM2.5 and reconstruction"
          x={[0, H - 1]}
          y={[0, 60]}
          height={300}
          xTicks={[0, 24, 48, 72, 96, 120, 144, 167]}
          xLabel="hour"
          yLabel="PM2.5 (µg/m³)"
          hlines={[{ y: THRESH, label: `threshold ${THRESH}` }]}
          series={[
            { points: series.map((v, t) => [t, v] as [number, number]), color: "var(--plot-1)", width: 1.1, label: "hourly series" },
            { points: recon.map((v, t) => [t, v] as [number, number]), color: "var(--accent)", width: 2, label: "reconstruction" },
            { points: times.map((t) => [t, series[t]] as [number, number]), dots: true, dotR: 2.6, color: "var(--accent)" },
          ]}
        />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">RMSE, withheld hours</div>
          <div className="mt-1 font-mono">{ev.rmse.toFixed(2)}</div>
        </div>
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Episodes caught</div>
          <div className="mt-1 font-mono">{ev.caught} / {ev.episodes}</div>
        </div>
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">False-alarm hours</div>
          <div className="mt-1 font-mono">{ev.falseAlarmHours}</div>
        </div>
      </div>
    </div>
  );
}
