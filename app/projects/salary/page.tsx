import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Note, ProjectHeader, References, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";

const p = bySlug("salary");
export const metadata: Metadata = { title: "Salary regression", description: p.summary };

type Coef = { b: number; se: number; lo: number; hi: number };
type D = {
  n: number;
  scatter: [number, number, number][];
  education_coef: Record<string, Coef>;
  experience_coef_M2: Coef;
  experience_sq_M2: Coef;
  experience_peak_years: number;
  r2: Record<string, number>;
  cv_rmse_log: Record<string, [number, number]>;
  breusch_pagan_p: number;
  resid_fitted_M2: [number, number][];
  profile_M2: { education: number; points: [number, number][] };
  exp_identity_share: number;
  m3_terms: Record<string, Coef>;
};

const pctEffect = (b: number) => `${(100 * (Math.exp(b) - 1)).toFixed(1)}%`;

export default function Salary() {
  const d: D = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data/salary.json"), "utf8"));
  const ed = d.scatter.map((r) => r[0]);
  const ex = d.scatter.map((r) => r[1]);
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const me = mean(ed);
  const mx = mean(ex);
  const corr =
    ed.reduce((s, v, i) => s + (v - me) * (ex[i] - mx), 0) /
    Math.sqrt(ed.reduce((s, v) => s + (v - me) ** 2, 0) * ex.reduce((s, v) => s + (v - mx) ** 2, 0));
  const e1 = d.education_coef.M1;
  const e2 = d.education_coef.M2;
  const e3 = d.education_coef.M3;
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main/analysis/salary`;
  const rows: [string, string, string][] = [
    ["M1", "education", "Marginal comparison"],
    ["M2", "+ experience, experience²", "Same point in a career"],
    ["M3", "+ gender, union, sector, married", "Also holding these fixed"],
  ];

  return (
    <Page>
      <ProjectHeader p={p}>
        <Note label="New version">
          My mentorship started with this question in a spreadsheet, modelling data scientists&apos; salaries. That
          original isn&apos;t available, so this is a new analysis written in 2026 on a public, classic dataset.
        </Note>
      </ProjectHeader>

      <Section n="01" title="Question">
        <p>
          What is an extra year of education associated with in pay? And how does the answer change once you compare
          people at the same point in their careers?
        </p>
        <p>
          Adding work experience to a graph of salary against education changes the question from a <em>marginal</em>{" "}
          comparison (all workers) to a <em>conditional</em> one (workers with the same experience). The two can give
          different answers, and seeing why is the point of the exercise.
        </p>
      </Section>

      <Section n="02" title="Data">
        <p>
          CPS1985 [1, 2]: {d.n} workers from the May 1985 US Current Population Survey, with hourly wage, years of
          education, years of potential experience, and demographic and job characteristics. It is old, small and
          American, chosen because it is public, well documented and a standard teaching dataset for exactly this
          model.
        </p>
        <p>
          &ldquo;Experience&rdquo; is <em>potential</em> experience, defined as age − education − 6 (true for{" "}
          {(100 * d.exp_identity_share).toFixed(1)}% of rows). So age, education and experience cannot all go into one
          model: any one is a linear combination of the other two.
        </p>
        <Figure
          provenance="Computed"
          caption={<>Hourly wage against years of education (log scale). Each dot is one worker. The spread at every level of education is large.</>}
        >
          <Plot
            ariaLabel="Wage vs education"
            x={[1, 19]}
            y={[1, 50]}
            logY
            yTicks={[2, 5, 10, 20, 50]}
            xTicks={[2, 6, 10, 14, 18]}
            xLabel="years of education"
            yLabel="hourly wage (1985 $)"
            legend={false}
            series={[{ points: d.scatter.map(([e, , w]) => [e + ((w * 37) % 1 - 0.5) * 0.5, w] as [number, number]), dots: true, dotR: 2, color: "var(--accent)", opacity: 0.5 }]}
          />
        </Figure>
      </Section>

      <Section n="03" title="Model">
        <p>The standard model of log wages (Mincer, [3]) is</p>
        <Tex block>{"\\log(\\text{wage}) = \\beta_0 + \\beta_1\\,\\text{educ} + \\beta_2\\,\\text{exper} + \\beta_3\\,\\text{exper}^2 + \\varepsilon ."}</Tex>
        <p>
          Logs make <Tex>{"\\beta_1"}</Tex> a proportional effect: <Tex>{"e^{\\beta_1}-1"}</Tex> is the percentage
          difference in wage per year of education, holding the other terms fixed. The squared term lets wages rise
          with experience and then level off. I fit three nested models by least squares, with heteroscedasticity-robust
          (HC3) standard errors.
        </p>
        <div className="overflow-x-auto mt-6">
          <table className="min-w-[600px] w-full text-sm">
            <thead>
              <tr className="text-faint text-left font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2">model</th>
                <th className="font-normal py-2">adds</th>
                <th className="font-normal py-2 text-right">education β₁ (95% CI)</th>
                <th className="font-normal py-2 text-right">per year</th>
                <th className="font-normal py-2 text-right">R²</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map(([k, adds]) => {
                const c = d.education_coef[k];
                return (
                  <tr key={k} className="border-t border-line">
                    <td className="py-2">{k}</td>
                    <td className="py-2 font-sans text-muted">{adds}</td>
                    <td className="py-2 text-right">{c.b.toFixed(3)} <span className="text-faint">[{c.lo.toFixed(3)}, {c.hi.toFixed(3)}]</span></td>
                    <td className="py-2 text-right">{pctEffect(c.b)}</td>
                    <td className="py-2 text-right">{d.r2[k].toFixed(3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n="04" title="Conditional relationships">
        <p>
          On its own, a year of education is associated with about <strong>{pctEffect(e1.b)}</strong> higher wages
          (M1). Holding experience fixed, it rises to <strong>{pctEffect(e2.b)}</strong> (M2).
        </p>
        <p>
          Why does controlling for experience make education look <em>more</em> valuable? In this sample, education
          and experience are negatively correlated (<Tex>{`r = ${corr.toFixed(2)}`}</Tex>): people who stayed in school
          longer have had fewer years to accumulate experience. M1 credits some of that lost experience to education,
          biasing its coefficient down. M2 compares people with the same experience, which removes that confusion. It is
          the &ldquo;extra axis&rdquo; on the spreadsheet graph, written as algebra.
        </p>
        <Figure
          provenance="Computed"
          caption={
            <>
              Line: predicted wage against experience from M2, at the median education ({d.profile_M2.education} years). Grey dots: observed wages (one above $30 is off the chart). Wages
              rise steeply early in a career and flatten, peaking at about{" "}
              {d.experience_peak_years.toFixed(0)} years of experience in this model.
            </>
          }
        >
          <Plot
            ariaLabel="Experience profile"
            x={[0, 50]}
            y={[0, 30]}
            yTicks={[0, 10, 20, 30]}
            xTicks={[0, 10, 20, 30, 40, 50]}
            xLabel="years of potential experience"
            yLabel="wage (1985 $/h)"
            legend={false}
            series={[
              { points: d.scatter.map(([, e, w]) => [e, w] as [number, number]), dots: true, dotR: 1.6, color: "var(--faint)", opacity: 0.35 },
              { points: d.profile_M2.points, color: "var(--accent)", width: 2.2 },
            ]}
          />
        </Figure>
      </Section>

      <Section n="05" title="Diagnostics">
        <Figure
          provenance="Computed"
          caption={<>Residuals against fitted values for M2. No strong curvature. A Breusch–Pagan test gives p = {d.breusch_pagan_p.toFixed(2)}, so there is no strong evidence of heteroscedasticity on the log scale; robust standard errors are used anyway.</>}
        >
          <Plot
            ariaLabel="Residuals vs fitted"
            x={[1.2, 2.8]}
            y={[-2.5, 2.5]}
            xTicks={[1.4, 1.8, 2.2, 2.6]}
            xLabel="fitted log wage"
            yLabel="residual"
            legend={false}
            hlines={[{ y: 0 }]}
            series={[{ points: d.resid_fitted_M2, dots: true, dotR: 2, color: "var(--plot-1)", opacity: 0.45 }]}
          />
        </Figure>
      </Section>

      <Section n="06" title="Predictive evaluation">
        <p>
          R² always rises when terms are added, so it can&apos;t tell you whether a richer model generalises. 10-fold
          cross-validation (repeated 20 times) measures error on held-out workers instead:
        </p>
        <div className="overflow-x-auto">
          <table className="min-w-[420px] text-sm font-mono">
            <thead>
              <tr className="text-faint text-left text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2 pr-10">model</th>
                <th className="font-normal py-2 text-right">CV RMSE (log wage)</th>
              </tr>
            </thead>
            <tbody>
              {(["baseline", "M1", "M2", "M3"] as const).map((k) => (
                <tr key={k} className="border-t border-line">
                  <td className="py-2 pr-10">{k === "baseline" ? "mean only" : k}</td>
                  <td className="py-2 text-right">{d.cv_rmse_log[k][0].toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5">
          Each model predicts held-out wages better than the last, but even M3 leaves most of the variation unexplained.
          Two workers with identical recorded characteristics can earn very different wages.
        </p>
      </Section>

      <Section n="07" title="What this does not show">
        <ul>
          <li>
            <strong>Not a causal effect.</strong> People who get more education differ in ability, family background and
            opportunities. β₁ describes how wages differ between groups, not what an extra year of school would do for
            any one person.
          </li>
          <li>The M3 coefficients on gender, union and sector are associations in 1985 US data, adjusted only for the variables in the model.</li>
          <li>Potential experience overstates actual experience for anyone who spent time out of work.</li>
          <li>534 workers, one country, one month, forty years ago.</li>
        </ul>
      </Section>

      <Section n="08" title="Code and references">
        <p>
          <a className="link" href={`${repo}/salary.py`}>analysis/salary/salary.py</a> (Python, statsmodels) writes the
          results this page reads.
        </p>
        <div className="mt-6">
          <References
            items={[
              <>E. R. Berndt, <em>The Practice of Econometrics: Classic and Contemporary</em>, Addison-Wesley, 1991.</>,
              <>C. Kleiber and A. Zeileis, <em>Applied Econometrics with R</em>, Springer, 2008 (AER package, CPS1985).</>,
              <>J. Mincer, <em>Schooling, Experience, and Earnings</em>, NBER, 1974.</>,
            ]}
          />
        </div>
      </Section>
    </Page>
  );
}
