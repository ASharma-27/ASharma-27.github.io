import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Note, ProjectHeader, Section } from "@/components/Blocks";
import ReconDemo from "@/components/ReconDemo";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";

const p = bySlug("reconciliation");
export const metadata: Metadata = { title: "Trade reconciliation", description: p.summary };

export default function Recon() {
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main`;
  return (
    <Page>
      <ProjectHeader p={p} />
      <Section n="01" title="The problem">
        <p>
          My mentor brought me a question from his own work: how can you tell whether two trading systems agree about
          the day&apos;s trades? The tempting check is to compare totals. It is also the wrong one. A trade booked twice
          in one system can exactly hide a trade that never arrived, and two errors in opposite directions cancel.
        </p>
        <p>
          The reliable check works record by record: match every trade by its identifier, then compare the fields that
          should agree. Everything left over is a break that needs a person to look at it.
        </p>
      </Section>
      <Section n="02" title="Method">
        <ol>
          <li>Group each system&apos;s records by trade ID. Any ID with more than one record is a duplicate.</li>
          <li>For each ID in A, look it up in B. If it is absent, it is missing from B.</li>
          <li>For matched IDs, compare quantity and side. Any difference is a break.</li>
          <li>Any ID in B that is not in A is missing from A.</li>
          <li>Report the breaks, not just a pass or fail on the totals.</li>
        </ol>
        <p>
          With hashing, this is linear in the number of records. The generator deliberately injects a duplicate that
          hides a missing trade of equal size, plus two offsetting quantity breaks, so the totals always agree.
        </p>
      </Section>
      <section className="py-14 border-b border-line">
        <div className="font-mono text-[0.72rem] text-faint">03</div>
        <h2 className="mt-1 font-serif text-[1.45rem] tracking-tight">Synthetic demonstration</h2>
        <p className="mt-3 text-muted max-w-[68ch]">
          Every record below is generated. No employer or financial-institution data is used.
        </p>
        <div className="mt-8 rounded-[3px] border border-line p-4 sm:p-6">
          <ReconDemo />
        </div>
      </section>
      <Section n="04" title="Limitations">
        <ul>
          <li>Real reconciliations rarely share a clean common ID. Matching often needs fuzzy keys such as time, symbol and size, with tolerances.</li>
          <li>Prices, timestamps, settlement dates and fees would also be compared. This demo checks only quantity and side.</li>
          <li>Partial fills and trade amendments make one-to-one matching many-to-one.</li>
        </ul>
        <Note>
          Code: <a className="link" href={`${repo}/lib/num/recon.ts`}>lib/num/recon.ts</a>, with a test that checks the
          injected faults are always found while the totals agree.
        </Note>
      </Section>
    </Page>
  );
}
