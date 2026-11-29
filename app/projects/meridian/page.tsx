import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { ButtonLink, Figure, Note, Pending, ProjectHeader, References, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";
import { ASSETS, rollingBacktest, toCorr } from "@/lib/num/covariance";

const p = bySlug("meridian");
export const metadata: Metadata = { title: "Arbor Modelling — Meridian", description: p.summary };

/**
 * Set to true only once the numbers below have been checked against the real
 * backtest output. Until then they appear in preview builds only.
 */
const MERIDIAN_RESULTS_VERIFIED = false;
const reported = {
  estimators: "an estimator weighted toward recent returns, and a shrinkage estimator",
  windows: 25,
  fitDays: 756,
  evalDays: 21,
  windowsDiffering: "20 of 25 windows differed by at least 10% in forecast volatility",
  outcome: "shrinkage tracked subsequent realised risk better on the test data and became Meridian's provisional default; the alternative is kept as a sensitivity check",
};

function CorrGrid({ C, title }: { C: number[][]; title: string }) {
  const n = C.length;
  const s = 30;
  return (
    <svg viewBox={`0 0 ${n * s + 40} ${n * s + 40}`} className="w-full h-auto font-mono text-[9px]" role="img" aria-label={title}>
      {C.map((row, i) =>
        row.map((v, j) => (
          <rect key={`${i}${j}`} x={30 + j * s} y={10 + i * s} width={s - 2} height={s - 2} fill="var(--accent)" opacity={0.05 + 0.9 * Math.max(0, v)} />
        )),
      )}
      {ASSETS.map((a, i) => (
        <text key={a} x={24} y={10 + i * s + s / 2 + 3} textAnchor="end" fill="var(--faint)">{a}</text>
      ))}
      <text x={30} y={n * s + 30} fill="var(--muted)">{title}</text>
    </svg>
  );
}

function Pipeline() {
  const steps = [
    ["Prices", "team"],
    ["Returns", "team"],
    ["Covariance estimate", "me"],
    ["Risk forecast", "me"],
    ["Optimisation", "team"],
    ["Backtest & report", "shared"],
  ] as const;
  const w = 118;
  return (
    <svg viewBox={`0 0 ${steps.length * (w + 16)} 110`} className="w-full h-auto font-mono text-[10.5px]" role="img" aria-label="Analytics pipeline">
      {steps.map(([s, who], i) => {
        const x = i * (w + 16);
        const stroke = who === "me" ? "var(--accent)" : who === "shared" ? "var(--faint)" : "var(--line)";
        return (
          <g key={s}>
            <rect x={x} y={20} width={w} height={44} rx={2} fill="var(--panel)" stroke={stroke} strokeWidth={who === "me" ? 1.6 : 1} />
            <text x={x + w / 2} y={46} textAnchor="middle" fill="var(--fg)">{s}</text>
            {i < steps.length - 1 && <path d={`M${x + w + 2},42 l12,0 m-4,-4 l4,4 l-4,4`} stroke="var(--faint)" fill="none" />}
          </g>
        );
      })}
      <rect x={0} y={84} width={10} height={10} fill="var(--panel)" stroke="var(--accent)" strokeWidth={1.6} />
      <text x={16} y={93} fill="var(--muted)">my main contribution</text>
      <rect x={200} y={84} width={10} height={10} fill="var(--panel)" stroke="var(--line)" />
      <text x={216} y={93} fill="var(--muted)">wider team</text>
    </svg>
  );
}

export default function Meridian() {
  const bt = rollingBacktest();
  const wins = bt.results;
  return (
    <Page>
      <ProjectHeader p={p}>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {site.links.arbor ? (
            <ButtonLink href={site.links.arbor}>Explore Arbor Modelling</ButtonLink>
          ) : (
            <Pending title="Add the Arbor Modelling link in content/site.ts to show the 'Explore Arbor Modelling' button" />
          )}
        </div>
      </ProjectHeader>

      <Section n="01" title="The question">
        <p className="font-serif text-[1.3rem] leading-snug !max-w-[44ch]">
          How reliable are portfolio risk estimates outside their original fitting data?
        </p>
        <p>
          Arbor Modelling is a collaborative venture started by university students in mathematics and business. It
          builds portfolio analytics software to help investors understand and manage their portfolios. Meridian is its
          portfolio risk and analytics engine. I joined the team while in Grade 11. My work began with checking
          teammates&apos; mathematics, and moved on to testing how the engine estimates risk.
        </p>
      </Section>

      <Section n="02" title="Why covariance">
        <p>
          A portfolio with weights <Tex>{"w"}</Tex> over assets with return covariance matrix <Tex>{"\\Sigma"}</Tex> has
          variance
        </p>
        <Tex block>{"\\sigma_p^2 = w^{\\top} \\Sigma\\, w ."}</Tex>
        <p>
          <Tex>{"\\Sigma"}</Tex> is never known; it is estimated from past returns. And it does not only affect the risk
          number on a report. A minimum-variance portfolio has weights{" "}
          <Tex>{"w \\propto \\Sigma^{-1}\\mathbf{1}"}</Tex>, so errors in the estimate are <em>inverted</em> and
          amplified by the optimiser. A choice of estimator therefore propagates into every downstream allocation,
          backtest and recommendation.
        </p>
        <p>Two broad families of estimator pull in different directions:</p>
        <ul>
          <li>
            <strong>Recency-weighted</strong> estimators, such as an exponentially weighted moving average, react quickly
            when markets change, at the cost of noise.
          </li>
          <li>
            <strong>Shrinkage</strong> estimators (Ledoit–Wolf) pull the noisy sample covariance toward a simpler,
            structured target. This trades a little bias for a large reduction in estimation error:
            <Tex block>{"\\hat\\Sigma = \\delta F + (1-\\delta) S, \\qquad 0 \\le \\delta \\le 1."}</Tex>
          </li>
        </ul>
      </Section>

      <Section n="03" title="My contribution">
        <p>The engine, product and data infrastructure are the work of the wider Arbor team. My part:</p>
        <ul>
          <li>Checking the mathematics behind model components, and later reviewing how estimators behave out of sample.</li>
          <li>Coding rolling-window backtests that fit each covariance estimator on a trailing window and score its risk forecast on the period that follows.</li>
          <li>Comparing two estimators, and helping the team choose a provisional default and keep the other as a sensitivity check.</li>
          <li>Tracing how that choice changes results downstream in the pipeline, and explaining the outcome in terms a beginner investor can use.</li>
        </ul>
        <Figure provenance="Illustrative" caption={<>The analytics pipeline at a high level. Simplified; not a description of Meridian&apos;s internal architecture.</>}>
          <Pipeline />
        </Figure>
        <Pending title="Confirm these details before they go live">
          <p>
            Your application describes: {reported.estimators}; {reported.windows} rolling windows of {reported.fitDays}{" "}
            trading days for fitting and {reported.evalDays} for evaluation; {reported.windowsDiffering}; and{" "}
            {reported.outcome}. These appear on the live site only once MERIDIAN_RESULTS_VERIFIED is set to true in this
            page, after checking them against the real backtest output. Also confirm what can be shown publicly and how
            the team wants to be credited.
          </p>
        </Pending>
        {MERIDIAN_RESULTS_VERIFIED && (
          <Note label="Result">
            Using {reported.windows} rolling windows ({reported.fitDays} trading days to fit, {reported.evalDays} to
            evaluate), {reported.windowsDiffering}. {reported.outcome[0].toUpperCase() + reported.outcome.slice(1)}.
          </Note>
        )}
      </Section>

      <Section n="04" title="The test, on synthetic data">
        <p>
          The real Meridian data and code are not public. To show how this kind of test works, I rebuilt it on{" "}
          <strong>synthetic returns</strong>: eight assets driven by a market factor and three sector factors, with
          market volatility that switches between calm and stressed regimes. I compare an exponentially weighted
          estimator (<Tex>{"\\lambda = 0.94"}</Tex>) with Ledoit–Wolf shrinkage toward a constant-correlation target,
          in {bt.windows} rolling windows ({bt.fit} days to fit, {bt.horizon} to evaluate), for an equally weighted
          portfolio.
        </p>
        <Figure
          provenance="Synthetic data"
          caption={
            <>
              <strong>Figure 1.</strong> Forecast {bt.horizon}-day volatility from each estimator against the volatility
              realised in the following {bt.horizon} days (dots). Shaded windows contain stressed days. Mean absolute
              error: EWMA <span className="font-mono">{bt.maeEwma.toFixed(2)}</span> pts, shrinkage{" "}
              <span className="font-mono">{bt.maeShrink.toFixed(2)}</span> pts. On this synthetic data, the two
              forecasts differ by at least 10% in {bt.windowsGap10} of {bt.windows} windows.
            </>
          }
        >
          <Plot
            ariaLabel="Forecast vs realised volatility"
            x={[0.5, bt.windows + 0.5]}
            y={[0, 10]}
            xTicks={[1, 5, 10, 15, 20, 25]}
            xLabel="evaluation window"
            yLabel="21-day volatility (%)"
            bands={wins.filter((w) => w.stressedShare > 0).map((w) => ({ x0: w.window - 0.5, x1: w.window + 0.5 }))}
            series={[
              { points: wins.map((w) => [w.window, w.ewma] as [number, number]), color: "var(--plot-3)", label: "EWMA forecast" },
              { points: wins.map((w) => [w.window, w.shrink] as [number, number]), color: "var(--accent)", width: 2, label: "shrinkage forecast" },
              { points: wins.map((w) => [w.window, w.realized] as [number, number]), dots: true, color: "var(--plot-1)", label: "realised" },
            ]}
          />
        </Figure>
        <p>
          Neither estimator wins everywhere. The recency-weighted one reacts to a regime change within days but
          overshoots after it ends; shrinkage over a three-year window is stable but slow. Which one is &ldquo;better&rdquo;
          depends on the data and on what the forecast is used for. That is exactly why the comparison has to be run
          out of sample, rather than settled by argument.
        </p>
        <Figure
          provenance="Synthetic data"
          caption={
            <>
              <strong>Figure 2.</strong> Correlation matrices estimated in the final window. Shrinkage intensity{" "}
              <Tex>{`\\delta = ${bt.lastDelta.toFixed(2)}`}</Tex>. Below: minimum-variance weights implied by each
              estimate. The same data gives visibly different allocations.
            </>
          }
        >
          <div className="grid grid-cols-2 gap-5">
            <CorrGrid C={toCorr(bt.lastEwma)} title="EWMA correlation" />
            <CorrGrid C={toCorr(bt.lastShrink)} title="shrinkage correlation" />
          </div>
          <table className="mt-5 w-full text-[0.8rem] font-mono">
            <thead>
              <tr className="text-faint">
                <td className="py-1">weight</td>
                {ASSETS.map((a) => <td key={a} className="py-1 text-right">{a}</td>)}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <td className="py-1 text-[var(--plot-3)]">EWMA</td>
                {bt.mvEwma.map((v, i) => <td key={i} className="py-1 text-right">{(100 * v).toFixed(0)}%</td>)}
              </tr>
              <tr className="border-t border-line">
                <td className="py-1 text-accent">shrink</td>
                {bt.mvShrink.map((v, i) => <td key={i} className="py-1 text-right">{(100 * v).toFixed(0)}%</td>)}
              </tr>
            </tbody>
          </table>
        </Figure>
      </Section>

      <Section n="05" title="Limitations">
        <ul>
          <li>Everything in Section 04 is synthetic and illustrates the method only. It says nothing about Meridian&apos;s actual results.</li>
          <li>Twenty-five windows is a small sample, and overlapping fitting windows are not independent tests.</li>
          <li>Realised volatility over 21 days is itself a noisy measurement of risk.</li>
          <li>A default chosen on one period can stop being the better choice when market conditions change, which is why it is provisional and the alternative is kept as a check.</li>
        </ul>
      </Section>

      <Section n="06" title="What I learned">
        <p>
          My <a className="link" href="/research/interpolation/">research on interpolation</a> taught me to look for
          where a model&apos;s guarantees stop. Arbor made the same question practical: a model has to be tested beyond
          its fitting data <em>before</em> someone else relies on its output, and the answer has to be explained in
          terms of what an investor actually needs to decide.
        </p>
      </Section>

      <Section n="07" title="References">
        <References
          items={[
            <>O. Ledoit and M. Wolf, &ldquo;Honey, I shrunk the sample covariance matrix,&rdquo; <em>Journal of Portfolio Management</em> 30(4), 110–119, 2004.</>,
            <>J.P. Morgan / Reuters, <em>RiskMetrics — Technical Document</em>, 4th ed., 1996.</>,
            <>H. Markowitz, &ldquo;Portfolio selection,&rdquo; <em>Journal of Finance</em> 7(1), 77–91, 1952.</>,
          ]}
        />
        <p className="mt-6 text-sm text-muted">
          Synthetic test code: <a className="link" href={`${site.links.github}/ASharma-27.github.io/blob/main/lib/num/covariance.ts`}>lib/num/covariance.ts</a>.
          No proprietary Arbor code, client information or financial data appears on this page.
        </p>
      </Section>
    </Page>
  );
}
