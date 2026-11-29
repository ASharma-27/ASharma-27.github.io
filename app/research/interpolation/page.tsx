import { Fragment } from "react";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { ButtonLink, Figure, Note, Pending, ProjectHeader, References, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import InterpPlayground from "@/components/InterpPlayground";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";
import { gaussLegendre, interpolate, l2Error, maxError, nodes, sample, TEST_FUNCTIONS } from "@/lib/num/interp";

const p = bySlug("interpolation");
export const metadata: Metadata = { title: "Lagrange interpolation at Legendre zeros", description: p.summary };

const runge = TEST_FUNCTIONS.find((t) => t.id === "runge")!.f;
const absf = TEST_FUNCTIONS.find((t) => t.id === "abs")!.f;

function clip(pts: [number, number][], lo: number, hi: number) {
  return pts.map(([x, y]) => [x, Math.max(lo, Math.min(hi, y))] as [number, number]);
}

export default function InterpolationPage() {
  // ---- Figure 1: Runge function, 11 nodes, two node choices
  const N1 = 11;
  const eq = interpolate(runge, "equispaced", N1);
  const lg = interpolate(runge, "legendre", N1);

  // ---- Figure 2: node positions for several n
  const nodeRows = [5, 9, 15, 25].map((n) => ({ n, lg: nodes("legendre", n), eq: nodes("equispaced", n) }));

  // ---- Figure 3: L2 error vs n, Runge
  const ns = Array.from({ length: 30 }, (_, i) => 2 * i + 2);
  const errRunge = (["legendre", "equispaced"] as const).map((fam) =>
    ns.map((n) => [n, l2Error(runge, interpolate(runge, fam, n).p)] as [number, number]),
  );

  // ---- Figure 4: |x| at Legendre zeros, log–log, with fitted slope
  const nsAbs = [4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128];
  const absErr = nsAbs.map((n) => [n, l2Error(absf, interpolate(absf, "legendre", n).p)] as [number, number]);
  const fitPts = absErr.filter(([n]) => n >= 16);
  const lx = fitPts.map(([n]) => Math.log(n));
  const ly = fitPts.map(([, e]) => Math.log(e));
  const mx = lx.reduce((a, b) => a + b, 0) / lx.length;
  const my = ly.reduce((a, b) => a + b, 0) / ly.length;
  const slope =
    lx.reduce((a, x, i) => a + (x - mx) * (ly[i] - my), 0) / lx.reduce((a, x) => a + (x - mx) ** 2, 0);
  const absMax = nsAbs.map((n) => [n, maxError(absf, interpolate(absf, "legendre", n).p)] as [number, number]);

  // ---- Table
  const tableNs = [5, 10, 20, 40];
  const table = TEST_FUNCTIONS.map((t) => ({
    t,
    lg: tableNs.map((n) => l2Error(t.f, interpolate(t.f, "legendre", n).p)),
    eq: tableNs.map((n) => l2Error(t.f, interpolate(t.f, "equispaced", n).p)),
  }));

  // ---- Worked example from the paper
  const e2 = l2Error(absf, interpolate(absf, "legendre", 2).p) ** 2;
  const e3 = l2Error(absf, interpolate(absf, "legendre", 3).p) ** 2;

  // ---- Identity check for the derivation
  const nId = 12;
  const gl = gaussLegendre(nId);
  const pid = interpolate(runge, "legendre", nId).p;
  const lhs = l2Error((x) => 0, pid) ** 2;
  const rhs = gl.x.reduce((a, x, i) => a + gl.w[i] * runge(x) ** 2, 0);

  const repo = `${site.links.github}/ASharma-27.github.io/blob/main`;

  return (
    <Page>
      <ProjectHeader p={p}>
        <p className="mt-6 text-sm text-muted max-w-[68ch]">
          Independent research begun the summer I taught myself calculus. It is not a published or peer-reviewed paper.
          The investigation was later developed into my IB Mathematics Extended Essay. The theorem at its centre is
          classical (Erdős and Turán, 1937); my work was to understand why it holds, and to test where its assumptions
          matter.
        </p>
      </ProjectHeader>

      <Section n="00" title="Abstract">
        <p>
          A polynomial of degree <Tex>{"n-1"}</Tex> can be made to agree with a function at any <Tex>{"n"}</Tex> points.
          Whether it also approximates the function <em>between</em> those points depends almost entirely on where the
          points are placed. With equally spaced points, the interpolants of the smooth function{" "}
          <Tex>{"1/(1+25x^2)"}</Tex> diverge as <Tex>{"n"}</Tex> grows. With the zeros of the Legendre polynomial{" "}
          <Tex>{"P_n"}</Tex>, the integrated squared error tends to zero for <em>every</em> continuous function on{" "}
          <Tex>{"[-1,1]"}</Tex>.
        </p>
        <p>
          This page sets out the argument for that result, which rests on the orthogonality of Legendre polynomials and
          the exactness of Gaussian quadrature, and checks it numerically on smooth, steep and non-smooth test
          functions, including <Tex>{"|x|"}</Tex>. All figures are computed from the code in this site&apos;s repository.
        </p>
      </Section>

      <Section n="01" title="Motivation">
        <p>
          Interpolation is the simplest model there is: it fits the data exactly. That makes it a clean place to ask a
          question that matters for every model, from a regression to a neural network: <em>agreeing with the data you
          were given says nothing, by itself, about the points you weren&apos;t given.</em>
        </p>
        <p>
          My interest came from Gaussian process models I had worked with, where a prediction is pinned down near
          observations and uncertain between them. Polynomial interpolation asks the same thing with no probability
          involved. If a polynomial matches a function at every node, what can be said about the gaps?
        </p>
      </Section>

      <Section n="02" title="Research question">
        <p className="font-serif text-[1.3rem] leading-snug !max-w-[46ch]">
          Why does Lagrange interpolation at the zeros of Legendre polynomials converge in mean square for every
          continuous function on <Tex>{"[-1,1]"}</Tex>, and how does the rate of convergence depend on the smoothness of
          the function?
        </p>
      </Section>

      <Section n="03" title="Background">
        <h3 className="font-serif text-lg mt-0 mb-2">Lagrange interpolation</h3>
        <p>
          Given distinct nodes <Tex>{"x_1,\\dots,x_n"}</Tex> in <Tex>{"[-1,1]"}</Tex>, there is exactly one polynomial{" "}
          <Tex>{"L_n f"}</Tex> of degree at most <Tex>{"n-1"}</Tex> with <Tex>{"L_n f(x_k)=f(x_k)"}</Tex>:
        </p>
        <Tex block>{"L_n f(x) = \\sum_{k=1}^{n} f(x_k)\\,\\ell_k(x), \\qquad \\ell_k(x) = \\prod_{j\\neq k} \\frac{x-x_j}{x_k-x_j}."}</Tex>
        <p>
          The operator <Tex>{"L_n"}</Tex> is linear, and it reproduces polynomials of degree below <Tex>{"n"}</Tex>{" "}
          exactly. For computation I use the barycentric form, which is numerically stable for well-chosen nodes [6].
        </p>

        <h3 className="font-serif text-lg mt-10 mb-2">Legendre polynomials and orthogonality</h3>
        <p>
          The Legendre polynomials satisfy <Tex>{"P_0=1,\\ P_1=x"}</Tex> and{" "}
          <Tex>{"(k+1)P_{k+1}(x) = (2k+1)\\,x\\,P_k(x) - k\\,P_{k-1}(x)"}</Tex>. They are orthogonal on{" "}
          <Tex>{"[-1,1]"}</Tex>:
        </p>
        <Tex block>{"\\int_{-1}^{1} P_j(x)P_k(x)\\,dx = \\frac{2}{2k+1}\\,\\delta_{jk}."}</Tex>
        <p>
          <Tex>{"P_n"}</Tex> has <Tex>{"n"}</Tex> distinct real zeros, all inside <Tex>{"(-1,1)"}</Tex>. These are the
          interpolation nodes studied here.
        </p>

        <h3 className="font-serif text-lg mt-10 mb-2">Gaussian quadrature</h3>
        <p>
          With the zeros of <Tex>{"P_n"}</Tex> as nodes, there are weights <Tex>{"\\lambda_k>0"}</Tex> such that
        </p>
        <Tex block>{"\\int_{-1}^{1} q(x)\\,dx = \\sum_{k=1}^{n} \\lambda_k\\, q(x_k) \\quad \\text{for every polynomial } q \\text{ of degree} \\le 2n-1,"}</Tex>
        <p>
          and <Tex>{"\\sum_k \\lambda_k = 2"}</Tex> (take <Tex>{"q=1"}</Tex>). Exactness up to degree{" "}
          <Tex>{"2n-1"}</Tex> is a direct consequence of orthogonality: divide <Tex>{"q"}</Tex> by <Tex>{"P_n"}</Tex>, and
          the quotient term integrates to zero against <Tex>{"P_n"}</Tex>.
        </p>

        <h3 className="font-serif text-lg mt-10 mb-2">Integrated squared error</h3>
        <p>The quantity of interest is the mean-square (L²) error</p>
        <Tex block>{"\\|f - L_n f\\|_2 = \\left( \\int_{-1}^{1} \\big(f(x) - L_n f(x)\\big)^2\\,dx \\right)^{1/2}."}</Tex>
        <p>
          This is weaker than uniform error: it allows the error to be large on small sets, but not on average.
        </p>
      </Section>

      <Section n="04" title="The argument">
        <p>
          This follows the proof in my paper, which uses the comparison-polynomial approach of Erdős and Turán [1].
          Write <Tex>{"I_n f"}</Tex> for the interpolant at the <Tex>{"n"}</Tex> zeros of <Tex>{"P_n"}</Tex>, and{" "}
          <Tex>{"E_n(f) = \\int_{-1}^{1} (f - I_n f)^2\\,dx"}</Tex>.
        </p>
        <p>
          <strong>Assumptions.</strong> <Tex>{"f"}</Tex> is continuous on <Tex>{"[-1,1]"}</Tex>; the nodes are the zeros
          of <Tex>{"P_n"}</Tex>; error is the unweighted squared integral.
        </p>
        <p>
          <strong>Step 1: positive weights.</strong> The quadrature weights are{" "}
          <Tex>{"w_{k,n} = \\int_{-1}^1 \\ell_{k,n}(x)\\,dx"}</Tex>. Applying the exact rule to{" "}
          <Tex>{"\\ell_{k,n}^2"}</Tex>, of degree <Tex>{"2n-2"}</Tex>, gives
        </p>
        <Tex block>{"w_{k,n} = \\sum_{j} w_{j,n}\\,\\ell_{k,n}(x_j)^2 = \\int_{-1}^{1} \\ell_{k,n}(x)^2\\,dx > 0, \\qquad \\sum_k w_{k,n} = 2."}</Tex>
        <p>
          <strong>Step 2: a comparison polynomial.</strong> Fix <Tex>{"\\varepsilon>0"}</Tex>. By the Weierstrass
          approximation theorem there is a polynomial <Tex>{"q"}</Tex>, of some degree <Tex>{"m"}</Tex>, with{" "}
          <Tex>{"|f(x)-q(x)|<\\varepsilon"}</Tex> on <Tex>{"[-1,1]"}</Tex>. Split the error through <Tex>{"q"}</Tex>:
        </p>
        <Tex block>{"f - I_n f = (f - q) + (q - I_n f)."}</Tex>
        <p>
          <strong>Step 3: exact quadrature on the polynomial part.</strong> For <Tex>{"n>m"}</Tex>,{" "}
          <Tex>{"q - I_n f"}</Tex> is a polynomial of degree at most <Tex>{"n-1"}</Tex>, so its square is integrated
          exactly. At the nodes <Tex>{"I_n f = f"}</Tex>, so
        </p>
        <Tex block>{"\\int_{-1}^{1} (q - I_n f)^2\\,dx = \\sum_{k=1}^{n} w_{k,n}\\,\\big(q(x_k) - f(x_k)\\big)^2 \\le \\varepsilon^2 \\sum_k w_{k,n} = 2\\varepsilon^2."}</Tex>
        <p>
          Positivity of the weights is what lets the nodal bound pass to the sum. And the bound does not grow with{" "}
          <Tex>{"n"}</Tex>. For equally spaced nodes there is no such rule, and this is exactly the step that fails.
        </p>
        <Note label="Check">
          Computed for the Runge function with <Tex>{`n=${nId}`}</Tex>: <Tex>{"\\int (I_n f)^2"}</Tex> ={" "}
          <span className="font-mono">{lhs.toFixed(12)}</span> and <Tex>{"\\sum w_k f(x_k)^2"}</Tex> ={" "}
          <span className="font-mono">{rhs.toFixed(12)}</span>.
        </Note>
        <p>
          <strong>Step 4: combine.</strong> The first gap satisfies <Tex>{"\\int (f-q)^2 \\le 2\\varepsilon^2"}</Tex>.
          With <Tex>{"(a+b)^2 \\le 2a^2 + 2b^2"}</Tex>,
        </p>
        <Tex block>{"E_n(f) \\le 2\\int_{-1}^{1}(f-q)^2\\,dx + 2\\int_{-1}^{1}(q-I_nf)^2\\,dx \\le 8\\varepsilon^2 \\qquad (n > m)."}</Tex>
        <p>
          Given any target <Tex>{"\\eta>0"}</Tex>, choose <Tex>{"\\varepsilon = \\sqrt{\\eta}/4"}</Tex>: then{" "}
          <Tex>{"E_n(f) \\le \\eta/2 < \\eta"}</Tex> for all <Tex>{"n>m"}</Tex>, which is the definition of{" "}
          <Tex>{"E_n(f)\\to 0"}</Tex>.
        </p>
        <p>
          <strong>What the argument does not give.</strong> Weierstrass guarantees that <Tex>{"q"}</Tex> exists but not
          how large its degree must be, so the proof gives no rate. A remark beyond the paper: taking <Tex>{"q"}</Tex>{" "}
          to be the best uniform approximation of degree <Tex>{"n-1"}</Tex> turns the same steps into{" "}
          <Tex>{"\\|f - I_nf\\|_2 \\le 2\\sqrt2\\,E^*_{n-1}(f)"}</Tex>, where <Tex>{"E^*"}</Tex> is the best-approximation
          error. Rates then follow from approximation theory: for <Tex>{"|x|"}</Tex>, Bernstein&apos;s{" "}
          <Tex>{"E^*_n(|x|)\\sim\\beta/n"}</Tex> [15] gives at least <Tex>{"O(1/n)"}</Tex>.
        </p>
      </Section>

      <Section n="05" title="Worked example: |x|">
        <p>
          The paper tests the scope of the theorem on <Tex>{"f(x)=|x|"}</Tex>, which is continuous but has a corner at
          0. With two nodes <Tex>{"\\pm 1/\\sqrt3"}</Tex>, the interpolant is the constant{" "}
          <Tex>{"1/\\sqrt3"}</Tex>; with three nodes <Tex>{"0, \\pm\\sqrt{3/5}"}</Tex> it is{" "}
          <Tex>{"\\sqrt{5/3}\\,x^2"}</Tex>. Integrating by hand:
        </p>
        <Tex block>{"E_2(|x|) = \\tfrac43 - \\tfrac{2}{\\sqrt3} \\approx 0.178633, \\qquad E_3(|x|) = \\tfrac43 - \\sqrt{\\tfrac53} \\approx 0.042339."}</Tex>
        <Note label="Check">
          The same integrals computed numerically by this site&apos;s code: <Tex>{"E_2"}</Tex> ={" "}
          <span className="font-mono">{e2.toFixed(6)}</span>, <Tex>{"E_3"}</Tex> ={" "}
          <span className="font-mono">{e3.toFixed(6)}</span>.
        </Note>
        <p>
          The paper also shows that interpolation is not the best fit. Among all lines <Tex>{"c+dx"}</Tex>,
        </p>
        <Tex block>{"\\int_{-1}^{1} (|x| - c - dx)^2\\,dx = \\tfrac16 + 2\\left(c-\\tfrac12\\right)^2 + \\tfrac23 d^2,"}</Tex>
        <p>
          minimised by <Tex>{"y=\\tfrac12"}</Tex> with error <Tex>{"\\tfrac16"}</Tex>, smaller than the two-node
          interpolant&apos;s 0.1786. Interpolation enforces the sampled values; least squares uses the whole interval. The
          theorem says the interpolation error tends to zero, not that it is optimal.
        </p>
      </Section>

      <Section n="06" title="Numerical experiments (new)">
        <p>
          The paper itself is analytical. The experiments in this section were computed for this site, to test the
          theorem beyond the two worked cases. Every number below is computed at build time. Errors are integrated with a 64-panel, 20-point composite
          Gauss–Legendre rule, with <Tex>{"x=0"}</Tex> on a panel boundary so the corner of <Tex>{"|x|"}</Tex> is
          handled accurately. The code is in{" "}
          <a className="link" href={`${repo}/lib/num/interp.ts`}>lib/num/interp.ts</a>, with checks in{" "}
          <a className="link" href={`${repo}/tests/numerics.test.ts`}>tests/numerics.test.ts</a>.
        </p>

        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 1.</strong> The Runge function <Tex>{"1/(1+25x^2)"}</Tex> (black) interpolated at 11 nodes.
              Equally spaced nodes (grey, dashed) overshoot badly near the ends. Legendre zeros (blue) cluster toward
              the endpoints and keep the interpolant close.
            </>
          }
        >
          <Plot
            ariaLabel="Runge function with two interpolants"
            x={[-1, 1]}
            y={[-0.5, 2]}
            xTicks={[-1, -0.5, 0, 0.5, 1]}
            series={[
              { points: clip(sample(eq.p, 600), -3, 3), color: "var(--faint)", dash: "4 4", label: "equally spaced, n = 11" },
              { points: sample(runge, 400), color: "var(--plot-1)", label: "f(x)" },
              { points: sample(lg.p, 600), color: "var(--accent)", width: 2, label: "Legendre zeros, n = 11" },
              { points: lg.xs.map((x, i) => [x, lg.ys[i]] as [number, number]), dots: true, color: "var(--accent)" },
              { points: eq.xs.map((x, i) => [x, eq.ys[i]] as [number, number]), dots: true, dotR: 2.2, color: "var(--faint)" },
            ]}
          />
        </Figure>

        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 2.</strong> Node positions for <Tex>{"n = 5, 9, 15, 25"}</Tex>. Legendre zeros (blue)
              crowd toward <Tex>{"\\pm1"}</Tex> with density proportional to <Tex>{"1/\\sqrt{1-x^2}"}</Tex>.
            </>
          }
        >
          <svg viewBox="0 0 640 220" className="w-full h-auto font-mono text-[10.5px]" role="img" aria-label="Node positions">
            {nodeRows.map((r, i) => {
              const y = 30 + i * 50;
              const sx = (x: number) => 70 + ((x + 1) / 2) * 550;
              return (
                <g key={r.n}>
                  <text x={10} y={y + 9} fill="var(--faint)">n = {r.n}</text>
                  <line x1={70} x2={620} y1={y} y2={y} stroke="var(--line)" />
                  <line x1={70} x2={620} y1={y + 16} y2={y + 16} stroke="var(--line)" />
                  {r.lg.map((x) => <circle key={`l${x}`} cx={sx(x)} cy={y} r={3} fill="var(--accent)" />)}
                  {r.eq.map((x) => <circle key={`e${x}`} cx={sx(x)} cy={y + 16} r={2.4} fill="var(--faint)" />)}
                </g>
              );
            })}
          </svg>
        </Figure>

        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 3.</strong> L² error for the Runge function as the number of nodes grows (log scale).
              Legendre zeros converge geometrically. Equally spaced nodes diverge, and past about 40 nodes rounding
              error is amplified as well.
            </>
          }
        >
          <Plot
            ariaLabel="L2 error versus n for Runge function"
            x={[2, 60]}
            y={[1e-9, 1e8]}
            logY
            xTicks={[2, 10, 20, 30, 40, 50, 60]}
            xLabel="number of nodes n"
            yLabel="L² error"
            series={[
              { points: errRunge[1], color: "var(--faint)", dash: "4 4", label: "equally spaced" },
              { points: errRunge[0], color: "var(--accent)", width: 2, label: "Legendre zeros" },
            ]}
          />
        </Figure>

        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 4.</strong> The non-smooth case <Tex>{"f(x)=|x|"}</Tex> at Legendre zeros, on log–log
              axes. The L² error still tends to zero, as the theorem guarantees. A least-squares fit over{" "}
              <Tex>{"n\\ge16"}</Tex> gives slope <span className="font-mono">{slope.toFixed(2)}</span>, so the error
              behaves like <Tex>{`n^{${slope.toFixed(2)}}`}</Tex> here. That is faster than the <Tex>{"O(1/n)"}</Tex>{" "}
              the bound guarantees, because the bound is not sharp. The maximum error (grey) decreases much more slowly.
            </>
          }
        >
          <Plot
            ariaLabel="Error for absolute value function, log-log"
            x={[Math.log10(4), Math.log10(128)]}
            y={[1e-4, 1]}
            logY
            xTicks={[4, 8, 16, 32, 64, 128].map(Math.log10)}
            xLabel="log₁₀ n"
            yLabel="error"
            series={[
              { points: absMax.map(([n, e]) => [Math.log10(n), e] as [number, number]), color: "var(--faint)", dash: "4 4", label: "max error" },
              { points: absErr.map(([n, e]) => [Math.log10(n), e] as [number, number]), color: "var(--accent)", width: 2, label: "L² error" },
              { points: absErr.map(([n, e]) => [Math.log10(n), e] as [number, number]), dots: true, color: "var(--accent)" },
            ]}
          />
        </Figure>

        <h3 className="font-serif text-lg mt-10 mb-3">L² error by function and node choice</h3>
        <div className="overflow-x-auto -mx-1">
          <table className="min-w-[560px] w-full text-sm font-mono border-collapse">
            <thead>
              <tr className="text-left text-faint text-[0.72rem] uppercase tracking-[0.1em]">
                <th className="py-2 pr-4 font-normal">f(x)</th>
                <th className="py-2 pr-4 font-normal">nodes</th>
                {tableNs.map((n) => (
                  <th key={n} className="py-2 pr-4 font-normal text-right">n = {n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map(({ t, lg, eq }) => (
                <Fragment key={t.id}>
                  <tr className="border-t border-line">
                    <td className="py-2 pr-4 font-sans" rowSpan={2}><Tex>{t.tex}</Tex></td>
                    <td className="py-2 pr-4 text-accent">Legendre</td>
                    {lg.map((e, i) => <td key={i} className="py-2 pr-4 text-right">{e.toExponential(1)}</td>)}
                  </tr>
                  <tr>
                    <td className="pb-2 pr-4 text-faint">equispaced</td>
                    {eq.map((e, i) => <td key={i} className="pb-2 pr-4 text-right text-faint">{e.toExponential(1)}</td>)}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <section className="py-14 border-b border-line">
        <div className="font-mono text-[0.72rem] text-faint">07</div>
        <h2 className="mt-1 font-serif text-[1.45rem] tracking-tight">Interpolation playground</h2>
        <p className="mt-3 text-muted max-w-[68ch]">
          Choose a function, a node family and a number of nodes. The interpolant and both error measures are computed
          live in your browser with the same code that produced the figures above.
        </p>
        <div className="mt-8 rounded-[3px] border border-line p-4 sm:p-6">
          <InterpPlayground />
        </div>
      </section>

      <Section n="08" title="Limitations">
        <ul>
          <li>
            <strong>Mean-square, not uniform.</strong> The theorem controls average error only. By Faber&apos;s theorem
            [16], no fixed scheme of nodes makes interpolants converge uniformly for every continuous function. Figure 4
            shows the maximum error for <Tex>{"|x|"}</Tex> falling far more slowly than the L² error.
          </li>
          <li>
            <strong>Continuity is essential to the argument.</strong> Step 2 relies on the Weierstrass theorem, which
            needs <Tex>{"f"}</Tex> continuous. Discontinuous functions are outside the scope of this investigation.
          </li>
          <li>
            <strong>Exact data.</strong> The analysis assumes exact function values. With noisy data, a polynomial that
            matches every observation also matches every error. That is the setting where regularisation, not
            interpolation, is appropriate.
          </li>
          <li>
            <strong>Floating point.</strong> For equally spaced nodes, rounding errors are amplified by the growing
            Lebesgue constant. Some of the divergence in Figure 3 past about 40 nodes is numerical, not mathematical.
          </li>
          <li>
            <strong>One interval, one weight.</strong> The results here use <Tex>{"[-1,1]"}</Tex> and weight 1. Other
            orthogonal-polynomial families lead to analogous results in their own weighted norms.
          </li>
        </ul>
      </Section>

      <Section n="09" title="Connections">
        <p>
          <strong>Model reliability.</strong> An interpolant has zero training error by construction, yet it can be
          arbitrarily wrong between nodes. Figure 1 is a picture of overfitting with no noise involved. The lesson that
          the <em>design</em> of where you observe matters as much as the fit carries over to experimental design and
          active learning.
        </p>
        <p>
          <strong>Regularisation.</strong> When data are noisy, one stops asking for exact agreement and instead
          penalises complexity (ridge regression, smoothing splines), trading a little bias for a large reduction in
          variance.
        </p>
        <p>
          <strong>Gaussian processes.</strong> In the noise-free limit, a Gaussian process posterior mean interpolates
          its observations exactly. Its posterior variance makes visible the same question this research asks: how much
          can we trust the model between the points? See the{" "}
          <a className="link" href="/projects/gaussian-processes/">Gaussian process project</a>.
        </p>
        <p>
          <strong>Numerical methods.</strong> The same nodes underpin Gaussian quadrature and spectral methods for
          differential equations, where they are chosen for exactly the stability property used in Step 1.
        </p>
      </Section>

      <Section n="10" title="Timeline">
        <ol className="!list-none !pl-0 space-y-4">
          {[
            ["Summer 2026", "Taught myself calculus and began the independent investigation of interpolation and convergence."],
            ["2026–27", "Wrote up the proof, worked examples and limitations as a research paper. The investigation was also developed into my IB Mathematics Extended Essay."],
            ["Nov 2026", "Paper typeset."],
            ["Nov 2026", "Interactive figures, numerical experiments and playground built for this page (new)."],
          ].map(([d, t], i) => (
            <li key={i} className="grid grid-cols-[8rem_1fr] gap-4 !mt-0">
              <span className="font-mono text-sm text-faint">{d}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
        <Pending title="Confirm the exact start date of the summer investigation" />
      </Section>

      <Section n="11" title="Paper and code">
        <div className="not-prose flex flex-wrap gap-4 items-center">
          <ButtonLink href="/papers/lagrange-interpolation-legendre-zeros.pdf">Download the paper (PDF, 18 pp.)</ButtonLink>
        </div>
        <p className="mt-6">
          About 3,900 words. Not published or peer-reviewed. Sections: constructing the interpolant;
          defining convergence; Legendre node properties; exact quadrature and positive weights; the convergence proof;
          a worked example with <Tex>{"|x|"}</Tex>; limitations, including noisy data and overfitting.
        </p>
        <ul>
          <li>
            Figures and playground: <a className="link" href={`${repo}/lib/num/interp.ts`}>lib/num/interp.ts</a>, tested in{" "}
            <a className="link" href={`${repo}/tests/numerics.test.ts`}>tests/numerics.test.ts</a>.
          </li>
        </ul>
      </Section>

      <Section n="12" title="References">
        <References
          items={[
            <>P. Erdős and P. Turán, &ldquo;On interpolation I. Quadrature- and mean-convergence in the Lagrange-interpolation,&rdquo; <em>Annals of Mathematics</em> 38(1), 142–155, 1937.</>,
            <>T. A. Driscoll and R. J. Braun, &ldquo;Polynomial interpolation,&rdquo; <em>Fundamentals of Numerical Computation</em>, online edition, §9.1.</>,
            <>F. M. S. Lima, &ldquo;Lecture notes on Legendre polynomials: their origin and main properties,&rdquo; arXiv:2210.10942v2, 2022 (rev. 2025).</>,
            <>Stanford University, &ldquo;Gaussian quadrature,&rdquo; MATH 114 lecture module.</>,
            <>MIT OpenCourseWare, <em>18.100A Real Analysis</em>, complete lecture notes, 2020.</>,
            <>J.-P. Berrut and L. N. Trefethen, &ldquo;Barycentric Lagrange interpolation,&rdquo; <em>SIAM Review</em> 46(3), 501–517, 2004.</>,
            <>T. Betcke, &ldquo;Introduction to interpolation,&rdquo; MATH0058 lecture notes, 2022.</>,
            <>T. Betcke, &ldquo;Numerical quadrature,&rdquo; MATH0058 lecture notes, 2022.</>,
            <>L. N. Trefethen, &ldquo;Six myths of polynomial interpolation and quadrature,&rdquo; <em>Mathematics Today</em> 47, 184–188, 2011.</>,
            <>L. N. Trefethen, <em>Approximation Theory and Approximation Practice</em>, lecture notes, 2010 (book: SIAM, 2013).</>,
            <>scikit-learn developers, &ldquo;Polynomial and spline interpolation,&rdquo; scikit-learn documentation.</>,
            <>University of Toronto, &ldquo;Regularization,&rdquo; CSC311: Introduction to Machine Learning.</>,
            <>University of California, Berkeley, &ldquo;Overfitting,&rdquo; Stat 20, Spring 2025.</>,
            <>C. Runge, &ldquo;Über empirische Funktionen und die Interpolation zwischen äquidistanten Ordinaten,&rdquo; <em>Zeitschrift für Mathematik und Physik</em> 46, 224–243, 1901.</>,
            <>S. Bernstein, &ldquo;Sur la meilleure approximation de |x| par des polynomes de degrés donnés,&rdquo; <em>Acta Mathematica</em> 37, 1–57, 1914.</>,
            <>G. Faber, &ldquo;Über die interpolatorische Darstellung stetiger Funktionen,&rdquo; <em>Jahresbericht der Deutschen Mathematiker-Vereinigung</em> 23, 1914.</>,
          ]}
        />
        <p className="mt-5 text-sm text-muted">[1]–[13] are the paper&apos;s own references. [14]–[16] were added for the material on this page that goes beyond the paper.</p>
      </Section>
    </Page>
  );
}
