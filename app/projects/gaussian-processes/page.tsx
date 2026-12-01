import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Layout";
import { Figure, Note, ProjectHeader, Section } from "@/components/Blocks";
import { Code } from "@/components/Code";
import { Heatmap } from "@/components/Heatmap";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import GpDemo from "@/components/GpDemo";
import { bySlug } from "@/content/projects";
import { site, describe } from "@/content/site";
import { argmax, initialWells, posteriorGrid, syntheticField, type Pt } from "@/lib/num/gp";

const p = bySlug("gaussian-processes");
export const metadata: Metadata = { title: "Gaussian processes", description: describe(p.summary) };

const G = 40;
const kern = { variance: 0.25, lengthscale: 0.15, noise: 1e-4 };

export default function GpPage() {
  const { pts, ys } = initialWells();
  const before = posteriorGrid(pts, ys, kern, G);

  // Greedy: add 6 observations, each at the current maximum posterior s.d.
  let P: Pt[] = [...pts];
  let Y = [...ys];
  const added: Pt[] = [];
  const trace: [number, number][] = [];
  const truth = Array.from({ length: G * G }, (_, i) => syntheticField([((i % G) + 0.5) / G, (Math.floor(i / G) + 0.5) / G]));
  const rmse = (m: Float64Array) => Math.sqrt(m.reduce((a, v, i) => a + (v - truth[i]) ** 2, 0) / m.length);
  let post = before;
  trace.push([P.length, rmse(post.mean)]);
  for (let s = 0; s < 6; s++) {
    const i = argmax(post.sd);
    const q: Pt = [((i % G) + 0.5) / G, (Math.floor(i / G) + 0.5) / G];
    added.push(q);
    P = [...P, q];
    Y = [...Y, syntheticField(q)];
    post = posteriorGrid(P, Y, kern, G);
    trace.push([P.length, rmse(post.mean)]);
  }
  const after = post;
  const avg = (a: Float64Array) => a.reduce((x, y) => x + y, 0) / a.length;

  // 1-D illustration of Bayesian updating along a transect y = 0.32
  const transect = (obsPts: Pt[], obsY: number[]) => {
    const g1 = posteriorGrid(obsPts, obsY, kern, G);
    const row = Math.round(0.32 * G - 0.5);
    return Array.from({ length: G }, (_, i) => ({ x: (i + 0.5) / G, m: g1.mean[row * G + i], s: g1.sd[row * G + i] }));
  };
  const tr = transect(P, Y);

  const repo = `${site.links.github}/ASharma-27.github.io/blob/main`;

  return (
    <Page>
      <ProjectHeader p={p}>
        <p className="mt-6 text-sm text-muted max-w-[68ch]">
          In my mentorship I worked with a model that treated underground reserves as a Gaussian process, updating the
          map as each new well was drilled. That dataset isn&apos;t mine to share, so this page rebuilds the idea from
          scratch on a <strong>clearly synthetic</strong> two-dimensional field.
        </p>
      </ProjectHeader>

      <Section n="01" title="Question">
        <p>
          You have measured a quantity at a handful of locations. What is your best estimate everywhere else, and, more
          importantly, how sure should you be? And where should the next measurement go?
        </p>
      </Section>

      <Section n="02" title="A distribution over functions">
        <p>
          A Gaussian process treats the unknown field <Tex>{"f"}</Tex> as random: any finite set of values{" "}
          <Tex>{"f(x_1),\\dots,f(x_n)"}</Tex> is jointly Gaussian, with covariance set by a kernel. I use the
          squared-exponential kernel
        </p>
        <Tex block>{"k(x,x') = \\sigma^2 \\exp\\!\\left(-\\frac{\\lVert x-x'\\rVert^2}{2\\ell^2}\\right),"}</Tex>
        <p>
          which says that nearby points have similar values, and that &ldquo;nearby&rdquo; means within a few length
          scales <Tex>{"\\ell"}</Tex>. Here <Tex>{"\\sigma"}</Tex> and <Tex>{"\\ell"}</Tex> are set by hand; in practice
          they are fitted by maximising the marginal likelihood, because a wrong length scale gives confidently wrong
          uncertainty. The kernel is also stationary, assuming the field varies equally fast everywhere.
        </p>
        <p>
          Conditioning on observations <Tex>{"y"}</Tex> at points <Tex>{"X"}</Tex> (Bayes&apos; theorem, applied to a
          Gaussian) gives a posterior that is again Gaussian, with
        </p>
        <Tex block>{"\\mu(x_*) = m + k_*^{\\top}(K+\\sigma_n^2 I)^{-1}(y - m), \\qquad \\operatorname{var}(x_*) = k(x_*,x_*) - k_*^{\\top}(K+\\sigma_n^2 I)^{-1}k_*."}</Tex>
        <p>
          The variance formula does not depend on the measured values at all, only on <em>where</em> they were taken.
          That is why the uncertainty map can be planned before any data arrive.
        </p>
        <p>
          In code, both formulas come from one Cholesky factorisation <Tex>{"K + \\sigma_n^2 I = LL^{\\top}"}</Tex>,
          which is more stable than inverting the matrix. Solving with <Tex>{"L"}</Tex> gives the weights{" "}
          <Tex>{"\\alpha"}</Tex> for the mean and the vector <Tex>{"v = L^{-1}k_*"}</Tex> for the variance:
        </p>
        <Code
          file="lib/num/gp.ts"
          region="posterior"
          caption={<>Exact inference on a grid. The factorisation costs <Tex>{"O(n^3)"}</Tex> in the number of observations: fine for wells, not for millions of points.</>}
        />
      </Section>

      <Section n="03" title="Before and after">
        <Figure
          provenance="Synthetic data"
          wide
          caption={
            <>
              <strong>Figure 1.</strong> Posterior standard deviation with the initial {pts.length} observations (left)
              and after {added.length} more, each placed where the uncertainty was highest (right, filled). Average
              s.d. falls from <span className="font-mono">{avg(before.sd).toFixed(3)}</span> to{" "}
              <span className="font-mono">{avg(after.sd).toFixed(3)}</span>. Uncertainty shrinks only near new
              observations.
            </>
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Heatmap values={before.sd} G={G} lo={0} hi={0.5} pts={pts} color="var(--fg)" label={`s.d., ${pts.length} observations`} />
            <Heatmap values={after.sd} G={G} lo={0} hi={0.5} pts={pts} highlight={added} color="var(--fg)" label={`s.d., ${P.length} observations`} />
          </div>
        </Figure>

        <Figure
          provenance="Synthetic data"
          wide
          caption={
            <>
              <strong>Figure 2.</strong> Posterior mean before and after the extra observations, beside the true
              synthetic field. RMSE against the truth falls from{" "}
              <span className="font-mono">{trace[0][1].toFixed(3)}</span> to{" "}
              <span className="font-mono">{trace[trace.length - 1][1].toFixed(3)}</span>.
            </>
          }
        >
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-3">
            <Heatmap values={before.mean} G={G} lo={-0.4} hi={1.15} pts={pts} label="mean, before" />
            <Heatmap values={after.mean} G={G} lo={-0.4} hi={1.15} pts={pts} highlight={added} label="mean, after" />
            <Heatmap values={Float64Array.from(truth)} G={G} lo={-0.4} hi={1.15} label="true field" />
          </div>
        </Figure>

        <Figure
          provenance="Synthetic data"
          caption={
            <>
              <strong>Figure 3.</strong> A slice through the final map along <Tex>{"y=0.32"}</Tex>: posterior mean
              (blue), a ±2 s.d. band, and the true field (black). The band pinches where the slice passes near an
              observation.
            </>
          }
        >
          <Plot
            ariaLabel="Transect"
            x={[0, 1]}
            y={[-0.6, 1.4]}
            series={[
              { points: tr.map((t) => [t.x, t.m + 2 * t.s] as [number, number]), color: "var(--faint)", dash: "3 3", label: "±2 s.d." },
              { points: tr.map((t) => [t.x, t.m - 2 * t.s] as [number, number]), color: "var(--faint)", dash: "3 3" },
              { points: Array.from({ length: 200 }, (_, i) => [i / 199, syntheticField([i / 199, 0.32])] as [number, number]), color: "var(--plot-1)", label: "true field" },
              { points: tr.map((t) => [t.x, t.m] as [number, number]), color: "var(--accent)", width: 2, label: "posterior mean" },
            ]}
          />
        </Figure>
      </Section>

      <section className="py-14 border-b border-line">
        <div className="font-mono text-[0.72rem] text-faint">04</div>
        <h2 className="mt-1 font-serif text-[1.45rem] tracking-tight">Try it</h2>
        <p className="mt-3 text-muted max-w-[68ch]">
          The model below runs in your browser. Add observations by clicking, or let it choose the most uncertain
          point. Shrinking the length scale makes each observation more local.
        </p>
        <div className="mt-8 rounded-[3px] border border-line p-4 sm:p-6">
          <GpDemo />
        </div>
      </section>

      <Section n="05" title="Connection to interpolation">
        <p>
          With the noise term set to zero, the posterior mean passes exactly through every observation. It is an
          interpolant, like the polynomials in my{" "}
          <Link className="link" href="/research/interpolation/">research on Legendre nodes</Link>. The difference is
          that the Gaussian process also reports how much to trust the interpolant between the points, and that the
          variance alone suggests where to look next. Choosing nodes well and choosing wells well are the same
          problem.
        </p>
        <Note>
          The greedy &ldquo;highest uncertainty&rdquo; rule used in Figure 1 is the simplest design rule. It ignores
          cost and the goal of the survey, which a real exploration plan would not.
        </Note>
      </Section>

      <p className="text-sm text-faint mt-10">
        Full source: <a className="link" href={`${repo}/lib/num/gp.ts`}>lib/num/gp.ts</a>, tested in{" "}
        <a className="link" href={`${repo}/tests/numerics.test.ts`}>tests/numerics.test.ts</a>.
      </p>
    </Page>
  );
}
