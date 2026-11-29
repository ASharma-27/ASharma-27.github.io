import { describe, expect, it } from "vitest";
import { gaussLegendre, integrate, interpolate, l2Error, legendre, maxError, TEST_FUNCTIONS } from "@/lib/num/interp";
import { posteriorGrid, initialWells, syntheticField, argmax } from "@/lib/num/gp";
import { ledoitWolfCC, rollingBacktest, sampleCov, simulateReturns } from "@/lib/num/covariance";
import { brassBuoyancy, sweptArea, waterDensityKell } from "@/lib/num/physics";

const byId = (id: string) => TEST_FUNCTIONS.find((t) => t.id === id)!.f;

describe("Gauss–Legendre nodes", () => {
  it("are zeros of P_n and weights sum to 2", () => {
    for (const n of [1, 2, 5, 12, 40]) {
      const { x, w } = gaussLegendre(n);
      for (const xi of x) expect(Math.abs(legendre(n, xi).p)).toBeLessThan(1e-12);
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(2, 12);
      for (const wi of w) expect(wi).toBeGreaterThan(0);
    }
  });
  it("integrate polynomials of degree 2n-1 exactly", () => {
    const n = 6;
    const { x, w } = gaussLegendre(n);
    for (let d = 0; d <= 2 * n - 1; d++) {
      const q = x.reduce((a, xi, i) => a + w[i] * xi ** d, 0);
      const exact = d % 2 ? 0 : 2 / (d + 1);
      expect(q).toBeCloseTo(exact, 12);
    }
  });
});

describe("Composite quadrature used for errors", () => {
  it("integrates |x| and smooth functions accurately", () => {
    expect(integrate(Math.abs)).toBeCloseTo(1, 12);
    expect(integrate(Math.exp)).toBeCloseTo(Math.E - 1 / Math.E, 12);
  });
});

describe("Mean-square convergence at Legendre zeros", () => {
  it("‖L_n f‖² equals the Gauss sum Σ λ_k f(x_k)² (the key identity)", () => {
    const f = byId("runge");
    for (const n of [5, 11, 20]) {
      const { xs, p } = interpolate(f, "legendre", n);
      const { w } = gaussLegendre(n);
      const gauss = xs.reduce((a, xi, i) => a + w[i] * f(xi) ** 2, 0);
      expect(integrate((x) => p(x) ** 2)).toBeCloseTo(gauss, 8);
    }
  });

  it("L2 error decreases toward 0 for Runge, |x| and tanh(10x)", () => {
    for (const id of ["runge", "abs", "tanh"]) {
      const f = byId(id);
      const errs = [5, 10, 20, 40, 60].map((n) => l2Error(f, interpolate(f, "legendre", n).p));
      for (let i = 1; i < errs.length; i++) expect(errs[i]).toBeLessThan(errs[i - 1]);
      expect(errs[errs.length - 1]).toBeLessThan(0.02);
    }
  });

  it("equispaced nodes diverge on the Runge function", () => {
    const f = byId("runge");
    const e10 = maxError(f, interpolate(f, "equispaced", 11).p);
    const e30 = maxError(f, interpolate(f, "equispaced", 31).p);
    expect(e30).toBeGreaterThan(e10);
    expect(e30).toBeGreaterThan(100);
  });
});

describe("Gaussian process", () => {
  it("shrinks uncertainty near observations and interpolates them", () => {
    const { pts, ys } = initialWells();
    const kern = { variance: 0.25, lengthscale: 0.15, noise: 1e-4 };
    const G = 30;
    const before = posteriorGrid(pts, ys, kern, G);
    const i = argmax(before.sd);
    const newPt: [number, number] = [((i % G) + 0.5) / G, (Math.floor(i / G) + 0.5) / G];
    const after = posteriorGrid([...pts, newPt], [...ys, syntheticField(newPt)], kern, G);
    expect(after.sd[i]).toBeLessThan(before.sd[i] * 0.2);
    for (let j = 0; j < G * G; j++) expect(after.sd[j]).toBeLessThanOrEqual(before.sd[j] + 1e-9);
  });
});

describe("Covariance estimators", () => {
  it("shrinkage intensity is in [0,1] and the result is symmetric", () => {
    const { R } = simulateReturns(500, 3);
    const { cov, delta } = ledoitWolfCC(R);
    expect(delta).toBeGreaterThanOrEqual(0);
    expect(delta).toBeLessThanOrEqual(1);
    for (let i = 0; i < cov.length; i++) for (let j = 0; j < cov.length; j++) expect(cov[i][j]).toBeCloseTo(cov[j][i], 15);
    expect(sampleCov(R)[0][0]).toBeGreaterThan(0);
  });
  it("runs the 25-window backtest", () => {
    const bt = rollingBacktest();
    expect(bt.results).toHaveLength(25);
    expect(bt.mvShrink.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
});

describe("Physics helpers", () => {
  it("Kell water density matches reference values", () => {
    expect(waterDensityKell(4)).toBeCloseTo(999.97, 1);
    expect(waterDensityKell(20)).toBeCloseTo(998.2, 1);
    expect(waterDensityKell(90)).toBeCloseTo(965.3, 0);
  });
  it("brass loses buoyancy as water warms", () => {
    expect(brassBuoyancy(90).Fb).toBeLessThan(brassBuoyancy(5).Fb);
  });
  it("Kepler: equal times sweep equal areas", () => {
    const e = 0.6;
    const a1 = sweptArea(0, 0.1, e);
    const a2 = sweptArea(0.45, 0.55, e);
    expect(a1).toBeCloseTo(a2, 5);
    expect(a1).toBeCloseTo((Math.PI * Math.sqrt(1 - e * e)) / 10, 5);
  });
});

import { reconcile, syntheticDay } from "@/lib/num/recon";
describe("Trade reconciliation", () => {
  it("equal totals still hide a duplicate, a missing trade and offsetting breaks", () => {
    for (const seed of [1, 2, 3, 42, 99]) {
      const { A, B } = syntheticDay(seed);
      const r = reconcile(A, B);
      expect(r.totalA).toBe(r.totalB);
      const kinds = r.issues.map((i) => i.kind).sort();
      expect(kinds).toEqual(["duplicate", "missing", "quantity", "quantity"]);
    }
  });
});

import { evaluate, reconstruct, sampleTimes, syntheticPM25 } from "@/lib/num/air";
describe("Air-quality reconstruction", () => {
  it("linear reconstruction matches samples and denser sampling catches more peaks", () => {
    const s = syntheticPM25();
    const t6 = sampleTimes(29, s.length, "linear");
    const r6 = reconstruct(s, t6, "linear");
    for (const t of t6) expect(r6[t]).toBeCloseTo(s[t], 10);
    const sparse = evaluate(s, reconstruct(s, sampleTimes(15, s.length, "linear"), "linear"), sampleTimes(15, s.length, "linear"));
    const dense = evaluate(s, reconstruct(s, sampleTimes(85, s.length, "linear"), "linear"), sampleTimes(85, s.length, "linear"));
    expect(dense.caught).toBeGreaterThanOrEqual(sparse.caught);
    expect(dense.rmse).toBeLessThan(sparse.rmse);
  });
});
