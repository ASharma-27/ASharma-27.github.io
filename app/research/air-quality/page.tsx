import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Layout";
import { Figure, Note, Pending, ProjectHeader, Section } from "@/components/Blocks";
import AirDemo from "@/components/AirDemo";
import { Plot } from "@/components/Plot";
import { bySlug } from "@/content/projects";
import { evaluate, reconstruct, sampleTimes, syntheticPM25, type Method } from "@/lib/num/air";

const p = bySlug("air-quality");
export const metadata: Metadata = { title: "Sampling and air-quality peaks", description: p.summary };

/** Real data, once supplied: public/data/air-quality.csv with one column "pm25" of hourly values. */
function loadSeries(): { series: number[]; real: boolean } {
  const f = path.join(process.cwd(), "public/data/air-quality.csv");
  if (fs.existsSync(f)) {
    const [, ...rows] = fs.readFileSync(f, "utf8").trim().split(/\r?\n/);
    return { series: rows.map((r) => Number(r.split(",")[0])), real: true };
  }
  return { series: syntheticPM25(), real: false };
}

export default function AirQuality() {
  const { series, real } = loadSeries();
  const H = series.length;
  const sweep = (m: Method) =>
    Array.from({ length: 11 }, (_, i) => i + 2).map((every) => {
      const t = sampleTimes(Math.floor((H - 1) / every) + 1, H, m);
      return [every, evaluate(series, reconstruct(series, t, m), t)] as const;
    });
  const lin = sweep("linear");
  const cheb = sweep("poly-chebyshev");
  const equi = sweep("poly-equispaced");

  return (
    <Page>
      <ProjectHeader p={p}>
        <Note label="Reconstruction">
          I originally ran this test during my research on interpolation, using public hourly air-quality data. This page is a
          later reconstruction written for the site.{" "}
          {real ? "It uses real hourly data." : "Until the original data is added, it runs on a clearly synthetic series."}
        </Note>
      </ProjectHeader>

      <Section n="01" title="Question">
        <p>
          Air-quality stations report hourly, but pollution episodes can last only a few hours. If a series is sampled
          less often and the gaps are filled by interpolation, how often are short peaks caught, and does the choice
          of interpolation method matter as much as how often you sample?
        </p>
        <p>
          It is the question from my <Link className="link" href="/research/interpolation/">research on
          interpolation</Link> asked of real-looking data: what can you say about the gaps between the points you
          have?
        </p>
      </Section>

      <Section n="02" title="Method">
        <ul>
          <li>Take an hourly PM2.5 series for one week ({H} hours).</li>
          <li>Keep only some hours as &ldquo;samples&rdquo; and withhold the rest.</li>
          <li>Reconstruct every hour from the samples, then compare with the withheld truth: error (RMSE), how many episodes above 25 µg/m³ the reconstruction catches, and how many hours it falsely flags.</li>
        </ul>
        <p>
          Three reconstructions: joining samples with straight lines; one global polynomial through regularly spaced
          samples; and one global polynomial through Chebyshev-spaced samples, which cluster toward the ends of the
          week as the theory recommends.
        </p>
      </Section>

      <section className="py-14 border-b border-line">
        <div className="font-mono text-[0.72rem] text-faint">03</div>
        <h2 className="mt-1 font-serif text-[1.45rem] tracking-tight">Try it</h2>
        <div className="mt-8 rounded-[3px] border border-line p-4 sm:p-6">
          <AirDemo series={series} />
        </div>
      </section>

      <Section n="04" title="Results">
        <Figure
          provenance={real ? "Computed" : "Synthetic data"}
          caption={<>Error on the withheld hours (log scale) as sampling gets sparser. Piecewise-linear reconstruction degrades gradually. A single polynomial through regularly spaced samples blows up between samples once there are more than a handful of them: the Runge phenomenon in a time series. Chebyshev spacing keeps a single polynomial far better behaved, but never better than straight lines here; and when samples are dense, rounding sample times to whole hours spoils the spacing and it fails too.</>}
        >
          <Plot
            ariaLabel="RMSE vs sampling interval"
            x={[2, 12]}
            y={[0.1, 1e6]}
            logY
            xTicks={[2, 4, 6, 8, 10, 12]}
            yTicks={[0.1, 1, 10, 100, 1e3, 1e4, 1e5, 1e6]}
            xLabel="sampling interval (hours)"
            yLabel="RMSE (µg/m³)"
            series={[
              { points: equi.map(([e, r]) => [e, Math.max(r.rmse, 0.1)] as [number, number]), color: "var(--faint)", dash: "4 3", label: "polynomial, regular" },
              { points: cheb.map(([e, r]) => [e, Math.max(r.rmse, 0.1)] as [number, number]), color: "var(--plot-3)", label: "polynomial, Chebyshev" },
              { points: lin.map(([e, r]) => [e, Math.max(r.rmse, 0.1)] as [number, number]), color: "var(--accent)", width: 2, label: "piecewise linear" },
            ]}
          />
        </Figure>
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full text-sm font-mono">
            <thead>
              <tr className="text-faint text-left text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2">every</th>
                {["piecewise linear", "polynomial, Chebyshev", "polynomial, regular"].map((h) => (
                  <th key={h} className="font-normal py-2 text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[2, 4, 6, 8, 12].map((e) => (
                <tr key={e} className="border-t border-line">
                  <td className="py-2">{e} h</td>
                  {[lin, cheb, equi].map((m, i) => {
                    const r = m[e - 2][1];
                    return (
                      <td key={i} className="py-2 text-right leading-snug">
                        {r.caught}/{r.episodes} caught
                        <br />
                        <span className="text-faint">{r.falseAlarmHours} false h · RMSE {r.rmse < 1000 ? r.rmse.toFixed(1) : r.rmse.toExponential(0)}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6">
          Counting &ldquo;episodes caught&rdquo; alone would be misleading: an oscillating polynomial crosses the threshold
          everywhere, so it &ldquo;catches&rdquo; peaks while raising false alarms for hours on end. Error and false alarms
          have to be read together. The lesson matches the research. Node placement controls whether a global interpolant
          is stable at all, but even a stable one only converges <em>on average</em>, and a brief peak is exactly the
          kind of local feature that mean-square convergence allows an approximation to miss. For detecting episodes,
          sampling often enough matters more than choosing a cleverer curve.
        </p>
        {!real && (
          <Pending title="Add the original data" items={["Hourly PM2.5 values as public/data/air-quality.csv (single column 'pm25')", "The station and source (e.g. a government open-data portal) and the dates covered"]} />
        )}
      </Section>

      <Section n="05" title="Limitations">
        <ul>
          <li>{real ? "One station and one week." : "The series is synthetic: a daily cycle plus four short episodes and noise."}</li>
          <li>Real monitoring uses continuous instruments, not sparse samples. The point here is the mathematics of reconstruction, not a monitoring design.</li>
          <li>The 25 µg/m³ threshold is illustrative.</li>
        </ul>
      </Section>
    </Page>
  );
}
