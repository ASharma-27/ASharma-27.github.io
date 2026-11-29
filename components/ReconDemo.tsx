"use client";

import { useMemo, useState } from "react";
import { reconcile, syntheticDay, type Issue, type Trade } from "@/lib/num/recon";

function describe(i: Issue) {
  switch (i.kind) {
    case "duplicate":
      return `${i.id} appears ${i.count} times in system ${i.system}`;
    case "missing":
      return `${i.id} (qty ${i.qty}) is missing from system ${i.from}`;
    case "quantity":
      return `${i.id}: quantity ${i.a} in A, ${i.b} in B`;
    case "side":
      return `${i.id}: ${i.a} in A, ${i.b} in B`;
  }
}

function Ledger({ title, rows, flag }: { title: string; rows: Trade[]; flag: (t: Trade, i: number) => string | null }) {
  return (
    <div className="min-w-0">
      <div className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">{title}</div>
      <table className="mt-2 w-full text-[0.82rem] font-mono">
        <thead>
          <tr className="text-faint text-left">
            <th className="font-normal py-1">id</th>
            <th className="font-normal py-1">sym</th>
            <th className="font-normal py-1">side</th>
            <th className="font-normal py-1 text-right">qty</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t, i) => {
            const f = flag(t, i);
            return (
              <tr key={i} className={`border-t border-line ${f ? "text-[var(--plot-3)]" : ""}`} title={f ?? undefined}>
                <td className="py-1">{t.id}</td>
                <td className="py-1">{t.symbol}</td>
                <td className="py-1">{t.side}</td>
                <td className="py-1 text-right">{t.qty}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function ReconDemo() {
  const [seed, setSeed] = useState(4);
  const { A, B } = useMemo(() => syntheticDay(seed), [seed]);
  const r = useMemo(() => reconcile(A, B), [A, B]);
  const bad = new Set(r.issues.map((i) => i.id));
  const sortedB = [...B].sort((x, y) => x.id.localeCompare(y.id));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="rounded-[3px] bg-fg text-bg px-3 py-2 text-sm font-medium hover:opacity-85">
          Generate another synthetic day
        </button>
        <span className="font-mono text-xs text-faint">seed {seed}</span>
      </div>
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-line py-4 text-sm">
        <div><div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Total qty, A</div><div className="mt-1 font-mono">{r.totalA}</div></div>
        <div><div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Total qty, B</div><div className="mt-1 font-mono">{r.totalB}</div></div>
        <div><div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Matched trades</div><div className="mt-1 font-mono">{r.matched} / {A.length}</div></div>
        <div><div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint">Breaks</div><div className="mt-1 font-mono text-[var(--plot-3)]">{r.issues.length}</div></div>
      </div>
      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        <Ledger title="System A (as booked)" rows={A} flag={(t) => (bad.has(t.id) ? "break" : null)} />
        <Ledger title="System B (sorted by id)" rows={sortedB} flag={(t) => (bad.has(t.id) ? "break" : null)} />
      </div>
      <div className="mt-8">
        <div className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Reconciliation report</div>
        <ol className="mt-3 space-y-1.5 text-sm">
          {r.issues.map((i, k) => (
            <li key={k} className="grid grid-cols-[6.5rem_1fr] gap-3">
              <span className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-[var(--plot-3)] pt-0.5">{i.kind}</span>
              <span>{describe(i)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
