import { rng } from "./linalg";

/** Synthetic trade reconciliation. All records are generated; no real data. */

export type Trade = { id: string; symbol: string; side: "BUY" | "SELL"; qty: number };

export type Issue =
  | { kind: "duplicate"; id: string; system: "A" | "B"; count: number }
  | { kind: "missing"; id: string; from: "A" | "B"; qty: number }
  | { kind: "quantity"; id: string; a: number; b: number }
  | { kind: "side"; id: string; a: string; b: string };

const SYMBOLS = ["NOVA", "KITE", "ORCA", "LUMA", "PIKE", "VELA"];
const SIZES = [100, 200, 250, 300, 400, 500, 750, 1000];

/**
 * Generate a day's trades as booked by system A, and system B's copy with
 * injected faults. The faults are chosen so both systems report the same
 * total quantity: a duplicated trade in B hides a missing trade of equal size,
 * and two quantity breaks offset each other.
 */
export function syntheticDay(seed: number, n = 14) {
  const u = rng(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(u() * a.length)];
  const A: Trade[] = Array.from({ length: n }, (_, i) => ({
    id: `T-${1001 + i}`,
    symbol: pick(SYMBOLS),
    side: u() < 0.5 ? "BUY" : "SELL",
    qty: pick(SIZES),
  }));
  // choose a duplicate and a missing trade of the same size
  const idx = A.map((_, i) => i).sort(() => u() - 0.5);
  let dup = idx[0];
  let miss = idx.find((j) => j !== dup && A[j].qty === A[dup].qty);
  if (miss === undefined) {
    miss = idx[1];
    A[miss] = { ...A[miss], qty: A[dup].qty };
  }
  const rest = idx.filter((j) => j !== dup && j !== miss);
  const [q1, q2] = rest;
  const delta = 50 * (1 + Math.floor(u() * 4));
  const B: Trade[] = [];
  A.forEach((t, j) => {
    if (j === miss) return;
    if (j === q1) B.push({ ...t, qty: t.qty + delta });
    else if (j === q2) B.push({ ...t, qty: t.qty - delta });
    else B.push({ ...t });
    if (j === dup) B.push({ ...t });
  });
  // shuffle B's order, as a second system would not share A's ordering
  B.sort(() => u() - 0.5);
  return { A, B };
}

export const total = (xs: Trade[]) => xs.reduce((a, t) => a + t.qty, 0);

// region: reconcile
export function reconcile(A: Trade[], B: Trade[]) {
  const group = (xs: Trade[]) => {
    const m = new Map<string, Trade[]>();
    for (const t of xs) m.set(t.id, [...(m.get(t.id) ?? []), t]);
    return m;
  };
  const gA = group(A);
  const gB = group(B);
  const issues: Issue[] = [];
  let matched = 0;
  for (const [sys, g] of [["A", gA], ["B", gB]] as const) {
    for (const [id, ts] of g) if (ts.length > 1) issues.push({ kind: "duplicate", id, system: sys, count: ts.length });
  }
  for (const [id, ta] of gA) {
    const tb = gB.get(id);
    if (!tb) {
      issues.push({ kind: "missing", id, from: "B", qty: ta[0].qty });
      continue;
    }
    const a = ta[0];
    const b = tb[0];
    let ok = true;
    if (a.qty !== b.qty) {
      issues.push({ kind: "quantity", id, a: a.qty, b: b.qty });
      ok = false;
    }
    if (a.side !== b.side) {
      issues.push({ kind: "side", id, a: a.side, b: b.side });
      ok = false;
    }
    if (ok) matched++;
  }
  for (const [id, tb] of gB) if (!gA.has(id)) issues.push({ kind: "missing", id, from: "A", qty: tb[0].qty });
  return { matched, issues, totalA: total(A), totalB: total(B) };
}
// endregion: reconcile
