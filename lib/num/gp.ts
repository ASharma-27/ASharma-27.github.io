import { backSubT, cholesky, forwardSub, rng } from "./linalg";

/**
 * Gaussian process regression on the unit square with a squared-exponential
 * kernel. Used for the spatial-prediction demo on a clearly synthetic field.
 */

export type Pt = [number, number];

export type Kernel = { variance: number; lengthscale: number; noise: number };

export function k(a: Pt, b: Pt, kern: Kernel): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return kern.variance * Math.exp(-(dx * dx + dy * dy) / (2 * kern.lengthscale * kern.lengthscale));
}

/**
 * Posterior mean and standard deviation on a G x G grid.
 * The prior mean is the sample mean of the observations.
 */
export function posteriorGrid(obs: Pt[], ys: number[], kern: Kernel, G: number) {
  const n = obs.length;
  const mean = new Float64Array(G * G);
  const sd = new Float64Array(G * G);
  const mu0 = n ? ys.reduce((a, b) => a + b, 0) / n : 0;

  if (n === 0) {
    mean.fill(mu0);
    sd.fill(Math.sqrt(kern.variance));
    return { mean, sd };
  }

  // region: posterior
  const K = obs.map((a, i) => obs.map((b, j) => k(a, b, kern) + (i === j ? kern.noise : 0)));
  const L = cholesky(K);
  const alpha = backSubT(L, forwardSub(L, ys.map((y) => y - mu0)));

  for (let gy = 0; gy < G; gy++) {
    for (let gx = 0; gx < G; gx++) {
      const p: Pt = [(gx + 0.5) / G, (gy + 0.5) / G];
      const ks = obs.map((o) => k(p, o, kern));
      let m = mu0;
      for (let i = 0; i < n; i++) m += ks[i] * alpha[i];
      const v = forwardSub(L, ks);
      let vv = 0;
      for (let i = 0; i < n; i++) vv += v[i] * v[i];
      const idx = gy * G + gx;
      mean[idx] = m;
      sd[idx] = Math.sqrt(Math.max(kern.variance - vv, 0));
    }
  }
  // endregion: posterior
  return { mean, sd };
}

/**
 * Synthetic "deposit thickness" field: a sum of smooth bumps plus a gentle
 * trend. Entirely made up for the demo; it stands in for the mentorship
 * dataset, which isn't shared here.
 */
export function syntheticField(p: Pt): number {
  const bumps: [number, number, number, number][] = [
    [0.28, 0.32, 0.13, 1.0],
    [0.7, 0.68, 0.16, 0.85],
    [0.78, 0.22, 0.09, 0.6],
    [0.3, 0.8, 0.08, -0.45],
  ];
  let v = 0.15 * p[0];
  for (const [cx, cy, s, a] of bumps) {
    const dx = p[0] - cx;
    const dy = p[1] - cy;
    v += a * Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
  }
  return v;
}

/** Deterministic initial "wells", with small measurement noise. */
export function initialWells(count = 7, seed = 11): { pts: Pt[]; ys: number[] } {
  const u = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < count; i++) pts.push([0.08 + 0.84 * u(), 0.08 + 0.84 * u()]);
  const ys = pts.map((p) => syntheticField(p) + 0.02 * (u() - 0.5));
  return { pts, ys };
}

export function argmax(a: Float64Array): number {
  let best = 0;
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i;
  return best;
}
