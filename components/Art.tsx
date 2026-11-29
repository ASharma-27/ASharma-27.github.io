import fs from "node:fs";
import nodePath from "node:path";
/**
 * Project preview images. Each is drawn from the project's own mathematics
 * (computed at build time) rather than from stock imagery.
 */
import { interpolate, sample, TEST_FUNCTIONS } from "@/lib/num/interp";
import { initialWells, posteriorGrid } from "@/lib/num/gp";
import { rollingBacktest, toCorr } from "@/lib/num/covariance";
import { orbitPosition, waterDensityKell } from "@/lib/num/physics";
import { reconstruct, sampleTimes, syntheticPM25 } from "@/lib/num/air";
import type { Art as ArtKind } from "@/content/projects";

const W = 400;
const H = 250;

function path(pts: [number, number][], sx: (x: number) => number, sy: (y: number) => number) {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("");
}

function InterpArt() {
  const f = TEST_FUNCTIONS[0].f;
  const eq = interpolate(f, "equispaced", 13);
  const lg = interpolate(f, "legendre", 13);
  const sx = (x: number) => 30 + ((x + 1) / 2) * (W - 60);
  const sy = (y: number) => H - 40 - y * (H - 90);
  const clip = (g: (x: number) => number) => sample((x) => Math.max(-0.6, Math.min(1.5, g(x))), 300);
  return (
    <>
      <path d={path(clip(eq.p), sx, sy)} fill="none" stroke="var(--faint)" strokeWidth={1.2} strokeDasharray="3 3" />
      <path d={path(sample(f, 300), sx, sy)} fill="none" stroke="var(--fg)" strokeWidth={1.4} />
      <path d={path(clip(lg.p), sx, sy)} fill="none" stroke="var(--accent)" strokeWidth={1.6} />
      {lg.xs.map((x) => (
        <circle key={x} cx={sx(x)} cy={sy(f(x))} r={2.6} fill="var(--accent)" />
      ))}
      {lg.xs.map((x) => (
        <line key={`t${x}`} x1={sx(x)} x2={sx(x)} y1={H - 22} y2={H - 16} stroke="var(--accent)" />
      ))}
    </>
  );
}

function CovArt() {
  const bt = rollingBacktest();
  const C = toCorr(bt.lastShrink);
  const n = C.length;
  const s = 22;
  const x0 = 34;
  const y0 = (H - n * s) / 2;
  const xs = bt.results.map((r) => r.window);
  const sx = (w: number) => 250 + ((w - 1) / 24) * 125;
  const sy = (v: number) => H - 40 - ((v - 2) / 8) * (H - 80);
  return (
    <>
      {C.map((row, i) =>
        row.map((v, j) => (
          <rect key={`${i}-${j}`} x={x0 + j * s} y={y0 + i * s} width={s - 2} height={s - 2} fill="var(--accent)" opacity={0.08 + 0.9 * Math.max(0, v)} />
        )),
      )}
      <path d={path(bt.results.map((r) => [r.window, r.shrink]), sx, sy)} fill="none" stroke="var(--accent)" strokeWidth={1.5} />
      <path d={path(bt.results.map((r) => [r.window, r.ewma]), sx, sy)} fill="none" stroke="var(--faint)" strokeWidth={1.2} strokeDasharray="3 3" />
      {bt.results.map((r) => (
        <circle key={r.window} cx={sx(r.window)} cy={sy(r.realized)} r={1.9} fill="var(--fg)" />
      ))}
      <line x1={sx(xs[0])} x2={sx(xs[xs.length - 1])} y1={H - 30} y2={H - 30} stroke="var(--line)" />
    </>
  );
}

function GpArt() {
  const { pts, ys } = initialWells();
  const G = 26;
  const { sd } = posteriorGrid(pts, ys, { variance: 0.25, lengthscale: 0.14, noise: 1e-4 }, G);
  const cell = (H - 30) / G;
  const top = Math.max(...Array.from(sd));
  const x0 = (W - G * cell) / 2;
  return (
    <>
      {Array.from(sd).map((v, i) => (
        <rect key={i} x={x0 + (i % G) * cell} y={15 + Math.floor(i / G) * cell} width={cell + 0.3} height={cell + 0.3} fill="var(--accent)" opacity={0.03 + 0.72 * (v / top) ** 1.5} />
      ))}
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={x0 + p[0] * G * cell} cy={15 + p[1] * G * cell} r={3.2} fill="var(--bg)" stroke="var(--fg)" strokeWidth={1.4} />
        </g>
      ))}
    </>
  );
}

function ArmArt() {
  // Schematic only: two bone segments and three triceps lines.
  const sh = [150, 70];
  const el = [250, 165];
  const wr = [340, 95];
  return (
    <>
      <circle cx={sh[0]} cy={sh[1]} r={12} fill="none" stroke="var(--faint)" />
      <line x1={sh[0]} y1={sh[1]} x2={el[0]} y2={el[1]} stroke="var(--fg)" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
      <line x1={el[0]} y1={el[1]} x2={wr[0]} y2={wr[1]} stroke="var(--fg)" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
      <path d={`M${sh[0] - 22},${sh[1] + 14} Q 190 170 ${el[0] + 8},${el[1] + 14}`} fill="none" stroke="var(--accent)" strokeWidth={2.4} />
      <path d={`M${sh[0] + 25},${sh[1] + 36} Q 215 160 ${el[0] + 8},${el[1] + 14}`} fill="none" stroke="var(--accent)" strokeWidth={1.6} opacity={0.6} />
      <path d={`M${sh[0] + 50},${sh[1] + 70} Q 230 168 ${el[0] + 8},${el[1] + 14}`} fill="none" stroke="var(--accent)" strokeWidth={1.6} opacity={0.35} />
      <path d={`M${sh[0] - 50},${sh[1] - 10} Q ${sh[0] - 40},${sh[1] + 40} ${sh[0] - 22},${sh[1] + 14}`} fill="none" stroke="var(--faint)" strokeDasharray="2 3" />
      <text x={40} y={H - 26} className="font-mono" fontSize={10} fill="var(--faint)">long · lateral · medial head</text>
    </>
  );
}

function RocketArt() {
  const cx = W / 2;
  return (
    <>
      <path d={`M${cx},36 C ${cx + 14},56 ${cx + 15},70 ${cx + 15},84 L ${cx + 15},186 L ${cx - 15},186 L ${cx - 15},84 C ${cx - 15},70 ${cx - 14},56 ${cx},36 Z`} fill="none" stroke="var(--fg)" strokeWidth={1.4} />
      <path d={`M${cx + 15},160 L ${cx + 38},196 L ${cx + 15},190`} fill="none" stroke="var(--fg)" strokeWidth={1.4} />
      <path d={`M${cx - 15},160 L ${cx - 38},196 L ${cx - 15},190`} fill="none" stroke="var(--fg)" strokeWidth={1.4} />
      <line x1={cx} y1={150} x2={cx} y2={190} stroke="var(--fg)" strokeWidth={1.4} />
      <line x1={cx - 15} y1={84} x2={cx + 15} y2={84} stroke="var(--line)" />
      <line x1={cx} y1={18} x2={cx} y2={34} stroke="var(--accent)" strokeWidth={1.4} />
      <path d={`M${cx - 5},24 L${cx},16 L${cx + 5},24`} fill="none" stroke="var(--accent)" strokeWidth={1.4} />
      <line x1={cx} y1={196} x2={cx} y2={226} stroke="var(--plot-3)" strokeWidth={1.4} />
      <path d={`M${cx - 5},218 L${cx},226 L${cx + 5},218`} fill="none" stroke="var(--plot-3)" strokeWidth={1.4} />
      <text x={cx + 12} y={26} fontSize={10} className="font-mono" fill="var(--accent)">F = ṁv</text>
      <text x={cx + 12} y={224} fontSize={10} className="font-mono" fill="var(--plot-3)">mg + D</text>
    </>
  );
}

function BuoyArt() {
  // The IA's measured mean buoyant force (public/data/buoyancy.csv) against the density-only prediction.
  const rows = fs
    .readFileSync(nodePath.join(process.cwd(), "public/data/buoyancy.csv"), "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((r) => r.split(",").map(Number));
  const pts = rows.map(([t, air, ...w]) => [t, air - w.reduce((a, b) => a + b, 0) / w.length] as [number, number]);
  const sx = (t: number) => 50 + (t / 95) * (W - 90);
  const sy = (f: number) => 30 + ((0.46 - f) / 0.46) * (H - 70);
  const f5 = pts[0][1];
  const dens = sample((t) => (f5 * waterDensityKell(t)) / waterDensityKell(5), 60, 5, 90);
  return (
    <>
      <line x1={50} x2={W - 40} y1={H - 40} y2={H - 40} stroke="var(--line)" />
      <line x1={50} x2={50} y1={30} y2={H - 40} stroke="var(--line)" />
      <path d={path(dens, sx, sy)} fill="none" stroke="var(--plot-3)" strokeWidth={1.4} strokeDasharray="5 4" />
      <path d={path(pts, sx, sy)} fill="none" stroke="var(--accent)" strokeWidth={1.6} />
      {pts.map(([t, f]) => (
        <circle key={t} cx={sx(t)} cy={sy(f)} r={3.2} fill="var(--accent)" />
      ))}
      <text x={58} y={H - 48} fontSize={10} className="font-mono" fill="var(--faint)">measured F_b vs density only</text>
    </>
  );
}

function OrbitArt() {
  const e = 0.6;
  const cx = W / 2 + 40;
  const cy = H / 2;
  const R = 120;
  const toS = ([x, y]: [number, number]) => [cx + R * x, cy - R * y] as const;
  const ring = Array.from({ length: 200 }, (_, i) => toS(orbitPosition(i / 199, e)));
  const wedge = (t0: number, t1: number) => {
    const ps = Array.from({ length: 30 }, (_, i) => toS(orbitPosition(t0 + ((t1 - t0) * i) / 29, e)));
    return `M${cx},${cy} ` + ps.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(" ") + " Z";
  };
  return (
    <>
      <path d={"M" + ring.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} fill="none" stroke="var(--faint)" />
      <path d={wedge(-0.04, 0.04)} fill="var(--accent)" opacity={0.25} stroke="var(--accent)" />
      <path d={wedge(0.46, 0.54)} fill="var(--accent)" opacity={0.25} stroke="var(--accent)" />
      <circle cx={cx} cy={cy} r={4} fill="var(--fg)" />
    </>
  );
}

function AirArt() {
  const s = syntheticPM25();
  const t = sampleTimes(29, s.length, "linear");
  const r = reconstruct(s, t, "linear");
  const sx = (x: number) => 20 + (x / (s.length - 1)) * (W - 40);
  const sy = (y: number) => H - 30 - (y / 55) * (H - 60);
  return (
    <>
      <line x1={20} x2={W - 20} y1={sy(25)} y2={sy(25)} stroke="var(--faint)" strokeDasharray="3 3" />
      <path d={path(s.map((v, i) => [i, v]), sx, sy)} fill="none" stroke="var(--fg)" strokeWidth={1} opacity={0.7} />
      <path d={path(r.map((v, i) => [i, v]), sx, sy)} fill="none" stroke="var(--accent)" strokeWidth={1.6} />
      {t.map((i) => <circle key={i} cx={sx(i)} cy={sy(s[i])} r={2} fill="var(--accent)" />)}
    </>
  );
}

function ReconArt() {
  const rows = 8;
  const missing = 5;
  const dup = 2;
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <rect x={60} y={30 + i * 24} width={110} height={16} fill={i === dup ? "var(--plot-3)" : "var(--panel)"} opacity={i === dup ? 0.6 : 1} />
          {i !== missing && <rect x={230} y={30 + i * 24} width={110} height={16} fill="var(--panel)" />}
          {i === missing && <rect x={230} y={30 + i * 24} width={110} height={16} fill="none" stroke="var(--accent)" strokeDasharray="3 3" />}
          <line x1={170} x2={230} y1={38 + i * 24} y2={38 + i * 24} stroke={i === missing ? "var(--accent)" : "var(--line)"} />
        </g>
      ))}
    </>
  );
}

function GenericGrid({ kind }: { kind: ArtKind }) {
  if (kind === "classify") {
    const d = JSON.parse(fs.readFileSync(nodePath.join(process.cwd(), "public/data/diabetes.json"), "utf8"));
    const m: number[][] = d.test[d.best_by_cv_auc].confusion;
    const v = m.map((r) => r.map((x) => x / Math.max(...m.flat())));
    return (
      <>
        {v.map((r, i) => r.map((x, j) => <rect key={`${i}${j}`} x={130 + j * 72} y={45 + i * 72} width={68} height={68} fill="var(--accent)" opacity={0.1 + x * 0.8} />))}
        <text x={130} y={210} fontSize={10} className="font-mono" fill="var(--faint)">test-set confusion matrix</text>
      </>
    );
  }
  if (kind === "regression") {
    // CPS1985: log wage against years of education, with the least-squares line (model M1).
    const d = JSON.parse(fs.readFileSync(nodePath.join(process.cwd(), "public/data/salary.json"), "utf8"));
    const pts: [number, number][] = d.scatter.map(([e, , w]: number[], i: number) => [e + (((i * 0.618) % 1) - 0.5) * 0.6, Math.log(w)]);
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n;
    const my = pts.reduce((a, p) => a + p[1], 0) / n;
    const b = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    const sx = (e: number) => 50 + ((e - 1) / 18) * (W - 90);
    const sy = (l: number) => 25 + ((3.9 - l) / 3.9) * (H - 60);
    return (
      <>
        <line x1={50} x2={W - 40} y1={H - 35} y2={H - 35} stroke="var(--line)" />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={sx(x)} cy={sy(y)} r={1.6} fill="var(--accent)" opacity={0.45} />
        ))}
        <line x1={sx(2)} x2={sx(18)} y1={sy(my + b * (2 - mx))} y2={sy(my + b * (18 - mx))} stroke="var(--fg)" strokeWidth={1.6} />
        <text x={56} y={H - 42} fontSize={10} className="font-mono" fill="var(--faint)">log wage vs years of education</text>
      </>
    );
  }
  if (kind === "vision") {
    return (
      <>
        {Array.from({ length: 48 }, (_, i) => (
          <rect key={i} x={90 + (i % 8) * 28} y={40 + Math.floor(i / 8) * 28} width={24} height={24} fill="var(--panel)" />
        ))}
      </>
    );
  }
  if (kind === "curriculum") {
    return (
      <>
        {["Coding", "CAD"].map((t, r) => (
          <g key={t}>
            <text x={50} y={92 + r * 70} fontSize={11} className="font-mono" fill="var(--muted)">{t}</text>
            {[0, 1, 2, 3, 4].map((k) => (
              <g key={k}>
                <circle cx={130 + k * 52} cy={88 + r * 70} r={6} fill={k < 3 ? "var(--accent)" : "none"} stroke="var(--accent)" />
                {k < 4 && <line x1={136 + k * 52} x2={176 + k * 52} y1={88 + r * 70} y2={88 + r * 70} stroke="var(--line)" />}
              </g>
            ))}
          </g>
        ))}
      </>
    );
  }
  if (kind === "tutoring") {
    const f = (x: number) => 0.6 * (x * x * x - x);
    const pts = sample(f, 200, -1.4, 1.4);
    const sx = (x: number) => W / 2 + x * 120;
    const sy = (y: number) => H / 2 - y * 110;
    return (
      <>
        <line x1={30} x2={W - 30} y1={H / 2} y2={H / 2} stroke="var(--line)" />
        <line x1={W / 2} x2={W / 2} y1={20} y2={H - 20} stroke="var(--line)" />
        <path d={path(pts, sx, sy)} fill="none" stroke="var(--fg)" strokeWidth={1.6} />
        <line x1={30} x2={W - 30} y1={sy(0.2)} y2={sy(0.2)} stroke="var(--accent)" strokeDasharray="4 3" />
        {[-1, 0, 1].map((r) => <circle key={r} cx={sx(r)} cy={sy(0)} r={3} fill="var(--accent)" />)}
      </>
    );
  }
  // workflow
  const steps = ["Register", "Check in", "Demo", "Pickup", "Setup", "Follow up"];
  return (
    <>
      {steps.map((s, i) => {
        const x = 40 + (i % 3) * 120;
        const y = 70 + Math.floor(i / 3) * 90;
        return (
          <g key={s}>
            <rect x={x} y={y} width={96} height={34} rx={2} fill="var(--panel)" stroke={i === 1 || i === 3 ? "var(--accent)" : "var(--line)"} />
            <text x={x + 48} y={y + 21} textAnchor="middle" fontSize={11} className="font-mono" fill="var(--muted)">{s}</text>
          </g>
        );
      })}
    </>
  );
}

export function Art({ kind, className = "" }: { kind: ArtKind; className?: string }) {
  const inner =
    kind === "interp" ? <InterpArt /> :
    kind === "covariance" ? <CovArt /> :
    kind === "gp" ? <GpArt /> :
    kind === "arm" ? <ArmArt /> :
    kind === "rocket" ? <RocketArt /> :
    kind === "buoyancy" ? <BuoyArt /> :
    kind === "orbit" ? <OrbitArt /> :
    kind === "recon" ? <ReconArt /> :
    kind === "air" ? <AirArt /> :
    <GenericGrid kind={kind} />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full h-auto block ${className}`} aria-hidden>
      {inner}
    </svg>
  );
}
