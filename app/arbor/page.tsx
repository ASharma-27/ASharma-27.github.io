import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { ButtonLink, Figure, Note, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Code } from "@/components/Code";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { site, describe } from "@/content/site";
import { ASSETS, rollingBacktest, toCorr } from "@/lib/num/covariance";

const p = bySlug("meridian");
export const metadata: Metadata = { title: "Arbor Modelling: Meridian risk analytics", description: describe(p.summary) };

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
        {site.links.arbor && (
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href={site.links.arbor}>Visit arbormodelling.com</ButtonLink>
          </div>
        )}
      </ProjectHeader>

      <Section n="01" title="The platform">
        <p>
          Arbor is decision-support software for retail investors: one place to research, understand and optimise a
          portfolio, built on the idea that good portfolio analysis shouldn&apos;t be a privilege of professional
          investors. It has two main tools.
        </p>
        <div className="grid gap-5 sm:grid-cols-2 mt-6 !max-w-none">
          <div className="rounded-[3px] border border-line bg-panel p-5">
            <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-faint">Research tool</div>
            <p className="mt-2 text-[0.95rem]">
              Pick a company; Arbor gathers financial statements, market data, news and analyst commentary, and turns
              them into a guided report.
            </p>
          </div>
          <div className="rounded-[3px] border border-line bg-panel p-5">
            <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-accent">Portfolio optimiser</div>
            <p className="mt-2 text-[0.95rem]">
              Import a portfolio; Arbor analyses its mix and risk and proposes an optimised strategy. Its risk analytics
              run on <strong>Meridian</strong>, the engine I work on.
            </p>
          </div>
        </div>
        <p className="mt-6">
          The prototype launched in August 2026, with trials from September. I joined the team in Grade 11. My work
          began with checking teammates&apos; mathematics and moved on to one question in Meridian:
        </p>
        <p className="font-serif text-[1.3rem] leading-snug !max-w-[44ch]">
          How reliable are portfolio risk estimates outside the data they were fitted on?
        </p>
        <Pending title="Meridian screenshots" items={["2–4 screenshots of Meridian or the portfolio optimiser (no client data)", "They go in public/images/arbor/ and content/media.ts"]} />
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
        <Figure provenance="Illustrative" caption={<>Where my work sits in the analytics pipeline, simplified.</>}>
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
        {MERIDIAN_RESULTS_VERIFIED ? (
          <Note label="Verified result">
            Using {reported.windows} rolling windows ({reported.fitDays} trading days to fit, {reported.evalDays} to
            evaluate), {reported.windowsDiffering}. {reported.outcome[0].toUpperCase() + reported.outcome.slice(1)}.
          </Note>
        ) : (
          <p>
            Meridian&apos;s code, data and results are internal to Arbor, so the figures below come from a rebuild of
            the same test on synthetic data, not from Meridian.
          </p>
        )}
      </Section>

      <Section n="04" title="The test, rebuilt on synthetic data">
        <p>
          To show how this kind of test works, I rebuilt it on{" "}
          <strong>synthetic returns</strong>: eight assets driven by a market factor and three sector factors, with
          market volatility that switches between calm and stressed regimes. I compare an exponentially weighted
          estimator (<Tex>{"\\lambda = 0.94"}</Tex>) with Ledoit–Wolf shrinkage toward a constant-correlation target,
          in {bt.windows} rolling windows ({bt.fit} days to fit, {bt.horizon} to evaluate), for an equally weighted
          portfolio.
        </p>
        <Code
          file="lib/num/covariance.ts"
          region="ewma"
          caption={<>The recency-weighted estimator: each day&apos;s outer product <Tex>{"r_t r_t^{\\top}"}</Tex> weighted by <Tex>{"\\lambda^{T-1-t}"}</Tex>.</>}
        />
        <p>
          The shrinkage estimator builds a constant-correlation target <Tex>{"F"}</Tex> (every pair of assets gets the
          average correlation <Tex>{"\\bar r"}</Tex>) and blends it with the sample covariance using the intensity{" "}
          <Tex>{"\\delta"}</Tex> that minimises expected error, following Ledoit and Wolf (2004):
        </p>
        <Code file="lib/num/covariance.ts" region="lw-target" caption="Constant-correlation target." />
        <Code file="lib/num/covariance.ts" region="lw-blend" caption={<>Optimal shrinkage intensity, clipped to [0, 1], and the blended estimate.</>} />
        <p>Each window fits both estimators on the trailing data and scores them on the days that follow, which they never saw:</p>
        <Code file="lib/num/covariance.ts" region="backtest" caption="One rolling window: fit, forecast, then measure realised volatility out of sample." />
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
          out of sample, rather than settled by argument. Twenty-five windows is still a small sample (overlapping
          fitting windows are not independent tests), and 21-day realised volatility is itself a noisy measure, which is
          why any default chosen this way stays provisional.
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

      <Section n="05" title="What I learned">
        <p>
          My <a className="link" href="/research/interpolation/">research on interpolation</a> taught me to look for
          where a model&apos;s guarantees stop. Arbor made the same question practical: a model has to be tested beyond
          its fitting data <em>before</em> someone else relies on its output, and the answer has to be explained in
          terms of what an investor actually needs to decide.
        </p>
      </Section>

      <p className="text-sm text-faint mt-10">
        No proprietary Arbor code, client information or financial data appears on this page. Full synthetic test:{" "}
        <a className="link" href={`${site.links.github}/ASharma-27.github.io/blob/main/lib/num/covariance.ts`}>lib/num/covariance.ts</a>.
      </p>
    </Page>
  );
}
