import { backSubT, cholesky, forwardSub, normal, rng, type Mat } from "./linalg";

/**
 * Covariance estimators and a rolling-window backtest, run on SYNTHETIC
 * returns. This is a teaching illustration of the kind of test described on
 * the Meridian page. It is not Meridian code, data or results.
 */

export const ASSETS = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2"];

/**
 * Simulate daily returns from a two-level factor model (market + sector)
 * whose market volatility switches between calm and stressed regimes.
 */
export function simulateReturns(T: number, seed = 7): { R: Mat; regime: number[] } {
  const u = rng(seed);
  const z = normal(u);
  const N = ASSETS.length;
  const sector = ASSETS.map((a) => "ABC".indexOf(a[0]));
  const beta = ASSETS.map((_, i) => 0.7 + 0.08 * i);
  const R: Mat = [];
  const regime: number[] = [];
  let stressed = false;
  for (let t = 0; t < T; t++) {
    if (u() < (stressed ? 0.02 : 0.006)) stressed = !stressed;
    regime.push(stressed ? 1 : 0);
    const mVol = stressed ? 0.019 : 0.0075;
    const m = mVol * z();
    const s = [0, 1, 2].map(() => 0.005 * z());
    const row = new Array<number>(N);
    for (let i = 0; i < N; i++) row[i] = 0.0002 + beta[i] * m + s[sector[i]] + 0.008 * z();
    R.push(row);
  }
  return { R, regime };
}

function demean(X: Mat): Mat {
  const T = X.length;
  const N = X[0].length;
  const mu = new Array<number>(N).fill(0);
  for (const r of X) for (let i = 0; i < N; i++) mu[i] += r[i] / T;
  return X.map((r) => r.map((v, i) => v - mu[i]));
}

export function sampleCov(X: Mat): Mat {
  const Y = demean(X);
  const T = Y.length;
  const N = Y[0].length;
  const S: Mat = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (const r of Y) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) S[i][j] += (r[i] * r[j]) / T;
  return S;
}

/** Exponentially weighted covariance (RiskMetrics style, zero mean), weights normalised over the window. */
// region: ewma
export function ewmaCov(X: Mat, lambda = 0.94): Mat {
  const T = X.length;
  const N = X[0].length;
  const S: Mat = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  let wsum = 0;
  for (let t = 0; t < T; t++) {
    const w = Math.pow(lambda, T - 1 - t);
    wsum += w;
    const r = X[t];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) S[i][j] += w * r[i] * r[j];
  }
  return S.map((row) => row.map((v) => v / wsum));
}
// endregion: ewma

/**
 * Ledoit–Wolf shrinkage toward the constant-correlation target
 * (Ledoit & Wolf, "Honey, I shrunk the sample covariance matrix", 2004).
 */
export function ledoitWolfCC(X: Mat): { cov: Mat; delta: number } {
  const Y = demean(X);
  const T = Y.length;
  const N = Y[0].length;
  const S = sampleCov(X);
  const sd = S.map((r, i) => Math.sqrt(r[i]));

  // region: lw-target
  let rbar = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) rbar += S[i][j] / (sd[i] * sd[j]);
  rbar /= N * (N - 1);

  const F: Mat = S.map((r, i) => r.map((v, j) => (i === j ? v : rbar * sd[i] * sd[j])));
  // endregion: lw-target

  // pi_ij and theta terms
  const pi: Mat = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const thII: Mat = Array.from({ length: N }, () => new Array<number>(N).fill(0)); // theta_{ii,ij}
  for (const r of Y) {
    for (let i = 0; i < N; i++) {
      const aii = r[i] * r[i] - S[i][i];
      for (let j = 0; j < N; j++) {
        const aij = r[i] * r[j] - S[i][j];
        pi[i][j] += (aij * aij) / T;
        thII[i][j] += (aii * aij) / T;
      }
    }
  }
  let piSum = 0;
  let rho = 0;
  let gamma = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      piSum += pi[i][j];
      gamma += (F[i][j] - S[i][j]) ** 2;
      if (i === j) rho += pi[i][i];
      else rho += (rbar / 2) * ((sd[j] / sd[i]) * thII[i][j] + (sd[i] / sd[j]) * thII[j][i]);
    }
  }
  // region: lw-blend
  const kappa = (piSum - rho) / gamma;
  const delta = Math.max(0, Math.min(1, kappa / T));
  const cov = S.map((r, i) => r.map((v, j) => delta * F[i][j] + (1 - delta) * v));
  // endregion: lw-blend
  return { cov, delta };
}

export function quad(w: number[], S: Mat): number {
  let s = 0;
  for (let i = 0; i < w.length; i++) for (let j = 0; j < w.length; j++) s += w[i] * S[i][j] * w[j];
  return s;
}

/** Fully invested minimum-variance weights  w ∝ Σ^{-1} 1. */
export function minVarWeights(S: Mat): number[] {
  const L = cholesky(S);
  const x = backSubT(L, forwardSub(L, S.map(() => 1)));
  const s = x.reduce((a, b) => a + b, 0);
  return x.map((v) => v / s);
}

export function toCorr(S: Mat): Mat {
  return S.map((r, i) => r.map((v, j) => v / Math.sqrt(S[i][i] * S[j][j])));
}

export type WindowResult = {
  window: number;
  ewma: number; // forecast 21-day vol (equal weight), %
  shrink: number;
  realized: number;
  gapPct: number; // |ewma - shrink| / shrink
  stressedShare: number; // share of evaluation days in the stressed regime
};

export function rollingBacktest(opts?: { fit?: number; horizon?: number; windows?: number; seed?: number }) {
  const fit = opts?.fit ?? 756;
  const horizon = opts?.horizon ?? 21;
  const windows = opts?.windows ?? 25;
  const T = fit + horizon * windows;
  const { R, regime } = simulateReturns(T, opts?.seed ?? 7);
  const N = ASSETS.length;
  const w = new Array<number>(N).fill(1 / N);

  const results: WindowResult[] = [];
  let lastEwma: Mat = [];
  let lastShrink: Mat = [];
  let lastDelta = 0;
  for (let k = 0; k < windows; k++) {
    const start = k * horizon;
    // region: backtest
    const fitX = R.slice(start, start + fit);
    const evalX = R.slice(start + fit, start + fit + horizon);
    const E = ewmaCov(fitX);
    const { cov: Sh, delta } = ledoitWolfCC(fitX);
    const fE = Math.sqrt(horizon * quad(w, E));
    const fS = Math.sqrt(horizon * quad(w, Sh));
    let rv = 0;
    for (const r of evalX) {
      const pr = r.reduce((a, v, i) => a + v * w[i], 0);
      rv += pr * pr;
    }
    const realized = Math.sqrt(rv);
    // endregion: backtest
    const stressed = regime.slice(start + fit, start + fit + horizon).reduce((a, b) => a + b, 0) / horizon;
    results.push({
      window: k + 1,
      ewma: 100 * fE,
      shrink: 100 * fS,
      realized: 100 * realized,
      gapPct: (100 * Math.abs(fE - fS)) / fS,
      stressedShare: stressed,
    });
    lastEwma = E;
    lastShrink = Sh;
    lastDelta = delta;
  }

  const mae = (key: "ewma" | "shrink") =>
    results.reduce((a, r) => a + Math.abs(r[key] - r.realized), 0) / results.length;

  return {
    results,
    lastEwma,
    lastShrink,
    lastDelta,
    maeEwma: mae("ewma"),
    maeShrink: mae("shrink"),
    windowsGap10: results.filter((r) => r.gapPct >= 10).length,
    mvEwma: minVarWeights(lastEwma),
    mvShrink: minVarWeights(lastShrink),
    fit,
    horizon,
    windows,
  };
}
