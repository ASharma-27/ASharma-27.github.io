/**
 * Polynomial interpolation on [-1, 1].
 *
 * Everything on the research page is computed with these functions, either at
 * build time (static figures) or in the browser (the playground). Nothing is
 * hard-coded.
 */

export type NodeFamily = "legendre" | "equispaced" | "chebyshev";

/** Legendre polynomial P_n(x) and its derivative, via the three-term recurrence. */
export function legendre(n: number, x: number): { p: number; dp: number } {
  if (n === 0) return { p: 1, dp: 0 };
  let p0 = 1;
  let p1 = x;
  for (let k = 2; k <= n; k++) {
    const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
    p0 = p1;
    p1 = p2;
  }
  // P_n'(x) = n (x P_n - P_{n-1}) / (x^2 - 1)
  const dp = (n * (x * p1 - p0)) / (x * x - 1);
  return { p: p1, dp };
}

/**
 * Zeros of P_n (Gauss–Legendre nodes) and the matching quadrature weights,
 * found with Newton's method from the standard asymptotic starting guess.
 * Returned in increasing order.
 */
export function gaussLegendre(n: number): { x: number[]; w: number[] } {
  const x = new Array<number>(n);
  const w = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    for (let it = 0; it < 100; it++) {
      const { p, dp } = legendre(n, z);
      const dz = p / dp;
      z -= dz;
      if (Math.abs(dz) < 1e-15) break;
    }
    const { dp } = legendre(n, z);
    x[n - 1 - i] = z;
    w[n - 1 - i] = 2 / ((1 - z * z) * dp * dp);
  }
  return { x, w };
}

export function nodes(family: NodeFamily, n: number): number[] {
  if (family === "legendre") return gaussLegendre(n).x;
  if (family === "chebyshev") {
    return Array.from({ length: n }, (_, k) => -Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));
  }
  if (n === 1) return [0];
  return Array.from({ length: n }, (_, k) => -1 + (2 * k) / (n - 1));
}

/** Barycentric weights w_j = 1 / prod_{k != j} (x_j - x_k), rescaled to max |w| = 1. */
export function baryWeights(xs: number[]): number[] {
  const n = xs.length;
  // Work in logs to avoid overflow/underflow for larger n.
  const logs = new Array<number>(n);
  const signs = new Array<number>(n);
  for (let j = 0; j < n; j++) {
    let s = 1;
    let l = 0;
    for (let k = 0; k < n; k++) {
      if (k === j) continue;
      const d = xs[j] - xs[k];
      if (d < 0) s = -s;
      l += Math.log(Math.abs(d));
    }
    logs[j] = -l;
    signs[j] = s;
  }
  const m = Math.max(...logs);
  return logs.map((l, j) => signs[j] * Math.exp(l - m));
}

/** Lagrange interpolant through (xs, ys), returned as an evaluator (barycentric 2nd form). */
export function interpolant(xs: number[], ys: number[]): (x: number) => number {
  const w = baryWeights(xs);
  return (x: number) => {
    let num = 0;
    let den = 0;
    for (let j = 0; j < xs.length; j++) {
      const d = x - xs[j];
      if (d === 0) return ys[j];
      const t = w[j] / d;
      num += t * ys[j];
      den += t;
    }
    return num / den;
  };
}

// Composite Gauss–Legendre rule used to measure errors: 64 panels x 20 points.
// x = 0 is a panel boundary, so the corner of |x| is integrated accurately.
const PANELS = 64;
const PANEL_RULE = gaussLegendre(20);

export function integrate(g: (x: number) => number, a = -1, b = 1): number {
  const h = (b - a) / PANELS;
  let s = 0;
  for (let p = 0; p < PANELS; p++) {
    const lo = a + p * h;
    for (let i = 0; i < PANEL_RULE.x.length; i++) {
      const x = lo + ((PANEL_RULE.x[i] + 1) * h) / 2;
      s += ((PANEL_RULE.w[i] * h) / 2) * g(x);
    }
  }
  return s;
}

/** L2 error  ( ∫_{-1}^{1} (f - p)^2 dx )^{1/2}. */
export function l2Error(f: (x: number) => number, p: (x: number) => number): number {
  return Math.sqrt(integrate((x) => (f(x) - p(x)) ** 2));
}

/** Max error sampled on a fine grid. */
export function maxError(f: (x: number) => number, p: (x: number) => number, samples = 4001): number {
  let m = 0;
  for (let i = 0; i < samples; i++) {
    const x = -1 + (2 * i) / (samples - 1);
    m = Math.max(m, Math.abs(f(x) - p(x)));
  }
  return m;
}

export function interpolate(f: (x: number) => number, family: NodeFamily, n: number) {
  const xs = nodes(family, n);
  const ys = xs.map(f);
  return { xs, ys, p: interpolant(xs, ys) };
}

export type TestFunction = {
  id: string;
  label: string;
  tex: string;
  f: (x: number) => number;
  note: string;
};

export const TEST_FUNCTIONS: TestFunction[] = [
  {
    id: "runge",
    label: "Runge function",
    tex: "\\frac{1}{1+25x^2}",
    f: (x) => 1 / (1 + 25 * x * x),
    note: "Smooth, but with poles at ±i/5 close to the interval. The classic failure case for equispaced nodes.",
  },
  {
    id: "abs",
    label: "Absolute value",
    tex: "|x|",
    f: (x) => Math.abs(x),
    note: "Continuous but not differentiable at 0. Convergence still holds, but slowly.",
  },
  {
    id: "exp",
    label: "Exponential",
    tex: "e^{x}",
    f: (x) => Math.exp(x),
    note: "Entire function. Every reasonable node choice converges very fast.",
  },
  {
    id: "sin",
    label: "Oscillation",
    tex: "\\sin(3\\pi x)",
    f: (x) => Math.sin(3 * Math.PI * x),
    note: "Needs enough nodes to resolve three periods before the error drops.",
  },
  {
    id: "tanh",
    label: "Steep transition",
    tex: "\\tanh(10x)",
    f: (x) => Math.tanh(10 * x),
    note: "Smooth but nearly a step. Nearby complex poles slow convergence.",
  },
];

export function sample(g: (x: number) => number, n = 400, a = -1, b = 1): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const x = a + ((b - a) * i) / (n - 1);
    return [x, g(x)];
  });
}
