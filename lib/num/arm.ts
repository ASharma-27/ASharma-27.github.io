/**
 * A deliberately simple 2-D geometric sketch of the triceps, for intuition only.
 * Straight-line muscle paths between assumed attachment points, plus a
 * constant-moment-arm wrap at the elbow. Dimensions are assumed round numbers,
 * not measurements, and this is NOT an OpenSim result.
 */
export type V = [number, number];

export const DIMS = { humerus: 0.3, forearm: 0.26, olecranonArm: 0.02 };

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k];
const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Shoulder flexion and elbow flexion in degrees (0, 0 = arm hanging straight). x is anterior, y is up. */
export function armGeometry(shoulderDeg: number, elbowDeg: number) {
  const ts = (shoulderDeg * Math.PI) / 180;
  const te = (elbowDeg * Math.PI) / 180;
  const u: V = [Math.sin(ts), -Math.cos(ts)]; // humerus direction
  const n: V = [-Math.cos(ts), -Math.sin(ts)]; // posterior side of the humerus
  const f: V = [u[0] * Math.cos(te) - u[1] * Math.sin(te), u[0] * Math.sin(te) + u[1] * Math.cos(te)];
  const shoulder: V = [0, 0];
  const elbow = mul(u, DIMS.humerus);
  const wrist = add(elbow, mul(f, DIMS.forearm));
  const insertion = add(elbow, mul(n, DIMS.olecranonArm));
  const origins = {
    long: [-0.012, -0.028] as V, // on the scapula: crosses the shoulder
    lateral: add(mul(u, 0.25 * DIMS.humerus), mul(n, 0.012)), // on the humerus
    medial: add(mul(u, 0.55 * DIMS.humerus), mul(n, 0.01)),
  };
  const wrap = DIMS.olecranonArm * te;
  const lengths = {
    long: dist(origins.long, insertion) + wrap,
    lateral: dist(origins.lateral, insertion) + wrap,
    medial: dist(origins.medial, insertion) + wrap,
  };
  return { shoulder, elbow, wrist, insertion, origins, lengths };
}

/** Length of each head relative to the arm-hanging, elbow-straight position. */
export function relativeLengths(shoulderDeg: number, elbowDeg: number) {
  const ref = armGeometry(0, 0).lengths;
  const g = armGeometry(shoulderDeg, elbowDeg).lengths;
  return { long: g.long / ref.long, lateral: g.lateral / ref.lateral, medial: g.medial / ref.medial };
}
