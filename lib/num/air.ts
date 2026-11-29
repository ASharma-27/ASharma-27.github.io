import { interpolant, nodes } from "./interp";
import { normal, rng } from "./linalg";

/**
 * Reconstructing an hourly air-quality series from sparse samples.
 * A later reconstruction of an earlier test; the default series is SYNTHETIC.
 */

export type Method = "linear" | "poly-equispaced" | "poly-chebyshev";

export function syntheticPM25(hours = 168, seed = 5): number[] {
  const u = rng(seed);
  const z = normal(u);
  const peaks = [
    [31, 2.2, 32],
    [58, 1.4, 24],
    [97, 3.0, 28],
    [139, 1.6, 36],
  ];
  return Array.from({ length: hours }, (_, t) => {
    let v = 11 + 4 * Math.sin((2 * Math.PI * (t - 7)) / 24) + 2 * Math.sin((2 * Math.PI * t) / 84);
    for (const [c, w, a] of peaks) v += a * Math.exp(-((t - c) ** 2) / (2 * w * w));
    return Math.max(0, v + 0.8 * z());
  });
}

/** Sample times (in hours) for a given number of samples and schedule. */
export function sampleTimes(n: number, hours: number, method: Method): number[] {
  if (method === "poly-chebyshev") {
    // Chebyshev points mapped to [0, hours-1], rounded to whole hours.
    const xs = nodes("chebyshev", n).map((x) => Math.round(((x + 1) / 2) * (hours - 1)));
    return Array.from(new Set(xs)).sort((a, b) => a - b);
  }
  return Array.from({ length: n }, (_, i) => Math.round((i * (hours - 1)) / (n - 1)));
}

// region: reconstruct
export function reconstruct(series: number[], times: number[], method: Method): number[] {
  const H = series.length;
  if (method === "linear") {
    return Array.from({ length: H }, (_, t) => {
      let j = 0;
      while (j < times.length - 2 && times[j + 1] < t) j++;
      const [t0, t1] = [times[j], times[j + 1]];
      const a = (t - t0) / (t1 - t0);
      return series[t0] * (1 - a) + series[t1] * a;
    });
  }
  const xs = times.map((t) => (2 * t) / (H - 1) - 1);
  const p = interpolant(xs, times.map((t) => series[t]));
  return Array.from({ length: H }, (_, t) => p((2 * t) / (H - 1) - 1));
}
// endregion: reconstruct

export function evaluate(series: number[], recon: number[], times: number[], threshold = 25) {
  const sampled = new Set(times);
  let se = 0;
  let k = 0;
  for (let t = 0; t < series.length; t++) {
    if (sampled.has(t)) continue;
    se += (series[t] - recon[t]) ** 2;
    k++;
  }
  // Episodes: maximal runs of hours above threshold in the true series.
  const episodes: [number, number][] = [];
  for (let t = 0; t < series.length; t++) {
    if (series[t] > threshold && (t === 0 || series[t - 1] <= threshold)) episodes.push([t, t]);
    if (series[t] > threshold) episodes[episodes.length - 1][1] = t;
  }
  const caught = episodes.filter(([a, b]) => {
    for (let t = Math.max(0, a - 1); t <= Math.min(series.length - 1, b + 1); t++) if (recon[t] > threshold) return true;
    return false;
  }).length;
  let falseAlarms = 0;
  for (let t = 0; t < series.length; t++) if (recon[t] > threshold && series[t] <= threshold) falseAlarms++;
  return { rmse: Math.sqrt(se / Math.max(k, 1)), episodes: episodes.length, caught, falseAlarmHours: falseAlarms };
}
