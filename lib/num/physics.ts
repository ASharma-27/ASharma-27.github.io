/**
 * Physics helpers for the explanatory notes and the buoyancy prediction.
 */

/**
 * Density of air-free pure water at 1 atm, kg/m^3, valid 0–150 °C.
 * G. S. Kell, J. Chem. Eng. Data 20(1), 97–105 (1975).
 */
export function waterDensityKell(tC: number): number {
  const t = tC;
  const num =
    999.83952 +
    16.945176 * t -
    7.9870401e-3 * t ** 2 -
    46.170461e-6 * t ** 3 +
    105.56302e-9 * t ** 4 -
    280.54253e-12 * t ** 5;
  return num / (1 + 16.87985e-3 * t);
}

/**
 * Predicted buoyant force on a solid brass mass vs water temperature.
 * Assumptions are explicit parameters; defaults are typical textbook values,
 * not measurements from the original experiment.
 */
export function brassBuoyancy(
  tC: number,
  opts?: { massKg?: number; rhoBrass20?: number; alphaLinear?: number; g?: number },
) {
  const m = opts?.massKg ?? 0.1;
  const rho20 = opts?.rhoBrass20 ?? 8500;
  const alpha = opts?.alphaLinear ?? 19e-6;
  const g = opts?.g ?? 9.81;
  const V20 = m / rho20;
  const V = V20 * (1 + 3 * alpha * (tC - 20));
  const Fb = waterDensityKell(tC) * V * g;
  return { V, Fb, apparentWeight: m * g - Fb };
}

/** Solve Kepler's equation M = E - e sin E for the eccentric anomaly E. */
export function eccentricAnomaly(M: number, e: number): number {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 50; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return E;
}

/** Position on an ellipse (a = 1) with the Sun at the focus (origin), at fraction tau of the period. */
export function orbitPosition(tau: number, e: number): [number, number] {
  const M = 2 * Math.PI * tau;
  const E = eccentricAnomaly(M, e);
  const b = Math.sqrt(1 - e * e);
  return [Math.cos(E) - e, b * Math.sin(E)];
}

/** Area swept from the focus between times tau0 and tau1 (numerical, fan of triangles). */
export function sweptArea(tau0: number, tau1: number, e: number, steps = 2000): number {
  let A = 0;
  let prev = orbitPosition(tau0, e);
  for (let i = 1; i <= steps; i++) {
    const cur = orbitPosition(tau0 + ((tau1 - tau0) * i) / steps, e);
    A += 0.5 * (prev[0] * cur[1] - prev[1] * cur[0]);
    prev = cur;
  }
  return A;
}
