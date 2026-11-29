"use client";

import { useMemo, useState } from "react";
import { Heatmap } from "./Heatmap";
import { argmax, initialWells, posteriorGrid, syntheticField, type Pt } from "@/lib/num/gp";

const G = 36;

export default function GpDemo() {
  const init = useMemo(() => initialWells(), []);
  const [pts, setPts] = useState<Pt[]>(init.pts);
  const [ys, setYs] = useState<number[]>(init.ys);
  const [ell, setEll] = useState(0.15);
  const [showTruth, setShowTruth] = useState(false);

  const kern = { variance: 0.25, lengthscale: ell, noise: 1e-4 };
  const post = useMemo(() => posteriorGrid(pts, ys, kern, G), [pts, ys, ell]); // eslint-disable-line react-hooks/exhaustive-deps
  const truth = useMemo(() => {
    const a = new Float64Array(G * G);
    for (let i = 0; i < G * G; i++) a[i] = syntheticField([((i % G) + 0.5) / G, (Math.floor(i / G) + 0.5) / G]);
    return a;
  }, []);
  const rmse = useMemo(() => {
    let s = 0;
    for (let i = 0; i < G * G; i++) s += (post.mean[i] - truth[i]) ** 2;
    return Math.sqrt(s / (G * G));
  }, [post, truth]);
  const meanSd = useMemo(() => post.sd.reduce((a, b) => a + b, 0) / post.sd.length, [post]);

  const add = (p: Pt) => {
    setPts((a) => [...a, p]);
    setYs((a) => [...a, syntheticField(p)]);
  };
  const drill = () => {
    const i = argmax(post.sd);
    add([((i % G) + 0.5) / G, (Math.floor(i / G) + 0.5) / G]);
  };
  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.width;
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) add([x, y]);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 text-sm">
        <button type="button" onClick={drill} className="rounded-[3px] bg-fg text-bg px-3 py-2 font-medium hover:opacity-85">
          Observe where uncertainty is highest
        </button>
        <button
          type="button"
          onClick={() => {
            setPts(init.pts);
            setYs(init.ys);
          }}
          className="rounded-[3px] border border-line px-3 py-2 text-muted hover:text-fg"
        >
          Reset
        </button>
        <label className="flex items-center gap-3">
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Length scale ℓ = {ell.toFixed(2)}</span>
          <input type="range" min={0.05} max={0.4} step={0.01} value={ell} onChange={(e) => setEll(+e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-muted">
          <input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} /> show the true field
        </label>
      </div>
      <p className="mt-3 text-sm text-muted">Click either map to add an observation at that point.</p>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div onClick={onClick} className="cursor-crosshair">
          <Heatmap values={showTruth ? truth : post.mean} G={G} lo={-0.4} hi={1.15} pts={pts} label={showTruth ? "true synthetic field" : "posterior mean"} />
        </div>
        <div onClick={onClick} className="cursor-crosshair">
          <Heatmap values={post.sd} G={G} lo={0} hi={0.5} pts={pts} color="var(--fg)" label="posterior standard deviation" />
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Observations</div>
          <div className="mt-1 font-mono">{pts.length}</div>
        </div>
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Mean posterior s.d.</div>
          <div className="mt-1 font-mono">{meanSd.toFixed(3)}</div>
        </div>
        <div>
          <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">RMSE vs truth</div>
          <div className="mt-1 font-mono">{rmse.toFixed(3)}</div>
        </div>
      </div>
    </div>
  );
}
