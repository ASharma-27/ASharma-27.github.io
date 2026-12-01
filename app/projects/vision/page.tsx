import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Code } from "@/components/Code";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { site, describe } from "@/content/site";
import { greyPng } from "@/lib/png";

const p = bySlug("vision");
export const metadata: Metadata = { title: "Face recognition", description: describe(p.summary) };

type MS = [number, number];
type D = {
  n_images: number;
  n_people: number;
  pixels: number;
  side: number;
  splits: number;
  train_per_person: number;
  test_per_person: number;
  pixel_distance: {
    edges: number[];
    same: number[];
    different: number[];
    nearest_is_other_person_share: number;
    different_below_same_p75_share: number;
  };
  accuracy: { pixels_1nn: MS; pca_1nn: [number, number, number][]; fisher_1nn: MS; pca100_svm: MS };
  verification_auc: Record<"pixels" | "pca" | "fisher", MS>;
  verification_k: number;
  explained_variance_cum: [number, number][];
  components_for_95pct: number;
  mean_face: number[];
  eigenfaces: number[][];
};

function load(): D | null {
  const f = path.join(process.cwd(), "public/data/vision.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}

const niceTicks = (max: number, n = 4) => {
  const raw = max / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6);
};
const pct = (v: number) => `${(100 * v).toFixed(1)}%`;
const steps = (edges: number[], h: number[]): [number, number][] =>
  h.flatMap((v, i) => [[edges[i], v], [edges[i + 1], v]] as [number, number][]);

export default function Vision() {
  const d = load();
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main/analysis/vision`;

  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="Question">
        <p>
          Two photographs of the same person can differ more, pixel by pixel, than photographs of two different people:
          lighting, angle and expression change everything. So a recogniser can&apos;t simply compare pixels. It has to
          compare a <em>representation</em> in which images of the same person land close together.
        </p>
        <p>
          This project compares three representations on the same data: raw pixels, principal components
          (&ldquo;eigenfaces&rdquo;, Turk and Pentland, 1991) and a discriminant projection (&ldquo;fisherfaces&rdquo;, Belhumeur et al., 1997). They are
          classical linear methods, chosen because every step can be written down and inspected, unlike a deep network.
          It is a study of representations on a small research dataset, not a surveillance or security tool.
        </p>
      </Section>

      <Section n="02" title="Data">
        <p>
          The Olivetti / AT&amp;T faces (Samaria and Harter, 1994): 400 greyscale images, 64 × 64 pixels, ten of each of 40 people,
          photographed at AT&amp;T Laboratories Cambridge in 1992–94 and distributed for research and teaching. It is
          small, old, photographed under controlled conditions and not diverse. Real photographs vary far more, and the
          dataset can say nothing about how error rates differ between groups of people, one of the central problems
          with deployed face recognition.
        </p>
        <p>
          No individual photograph is shown on this page. The only images are averages over the whole dataset.
        </p>
      </Section>

      <Section n="03" title="Method">
        <p>
          A single split gives a noisy accuracy, so the script repeats the experiment on random splits: each time, 7
          photos of each person are used for fitting and the other 3 are held out. Principal components are fitted on
          the training photos only, and a held-out photo is labelled with the identity of its nearest training photo in
          the first <Tex>k</Tex> components:
        </p>
        <Code file="analysis/vision/eigenfaces.py" region="eigenfaces" caption="Eigenfaces: project onto the leading principal components, then nearest neighbour, for every k." />
        <p>
          Fisherfaces add a second projection that maximises the spread between people relative to the spread within
          each person. With fewer photos than pixels the within-person scatter matrix is singular, so PCA first
          reduces the dimension:
        </p>
        <Code file="analysis/vision/eigenfaces.py" region="fisherfaces" caption="Fisherfaces: PCA to n − c dimensions, then linear discriminant analysis to c − 1." />
      </Section>

      {d ? (
        <>
          <Section n="04" title="Distance in pixel space">
            <p>
              Treat each image as a vector <Tex>{"x \\in \\mathbb{R}^{4096}"}</Tex> and measure Euclidean distance. For{" "}
              <strong>{pct(d.pixel_distance.nearest_is_other_person_share)}</strong> of images, the closest other image
              in the dataset is of a <em>different</em> person, and{" "}
              {pct(d.pixel_distance.different_below_same_p75_share)} of different-person pairs are closer together than
              the most distant quarter of same-person pairs. Wherever the two distributions below overlap, pixel distance
              alone can&apos;t tell &ldquo;same person&rdquo; from &ldquo;different person&rdquo;.
            </p>
            <Figure
              provenance="Computed"
              caption={<>Distribution of pixel distances between pairs of images. Blue: same person. Grey: different people.</>}
            >
              <Plot
                ariaLabel="Pixel distance distributions"
                x={[d.pixel_distance.edges[0], d.pixel_distance.edges[d.pixel_distance.edges.length - 1]]}
                y={[0, Math.max(...d.pixel_distance.same, ...d.pixel_distance.different) * 1.1]}
                xTicks={niceTicks(d.pixel_distance.edges[d.pixel_distance.edges.length - 1])}
                yTicks={niceTicks(Math.max(...d.pixel_distance.same, ...d.pixel_distance.different) * 1.1)}
                xLabel="pixel distance between two images"
                yLabel="share of pairs"
                series={[
                  { points: steps(d.pixel_distance.edges, d.pixel_distance.different), color: "var(--faint)", width: 1.8, label: "different people" },
                  { points: steps(d.pixel_distance.edges, d.pixel_distance.same), color: "var(--accent)", width: 2, label: "same person" },
                ]}
              />
            </Figure>
          </Section>

          <Section n="05" title="Eigenfaces">
            <p>
              Principal component analysis finds the orthogonal directions along which the images vary most. Writing
              each face as the mean face plus a weighted sum of the first <Tex>k</Tex> components,
            </p>
            <Tex block>{"x \\approx \\bar{x} + \\sum_{j=1}^{k} z_j\\, u_j, \\qquad z_j = u_j^{\\top}(x-\\bar{x}),"}</Tex>
            <p>
              turns 4096 numbers into <Tex>k</Tex>. Here {d.components_for_95pct} components keep 95% of the variance.
              In face images the first few components often capture lighting and pose rather than identity (Belhumeur et al., 1997), so the
              directions that vary most are not necessarily the ones that tell people apart.
            </p>
            <Figure
              provenance="Computed"
              caption={<>Mean face (left) and the first eight principal components, rescaled to grey levels. Each is an average over all 400 images, not any one person.</>}
            >
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-2 max-w-[720px]">
                {[d.mean_face, ...d.eigenfaces].map((img, i) => (
                  <figure key={i} className="m-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={greyPng(img, d.side)}
                      alt={i === 0 ? "Mean face" : `Principal component ${i}`}
                      width={d.side}
                      height={d.side}
                      className="w-full h-auto rounded-[2px]"
                      style={{ imageRendering: "pixelated" }}
                    />
                    <figcaption className="mt-1 text-center font-mono text-[0.66rem] text-faint">{i === 0 ? "mean" : `u${i}`}</figcaption>
                  </figure>
                ))}
              </div>
            </Figure>
          </Section>

          <Section n="06" title="Recognition">
            <p>
              For each of {d.splits} random splits, {d.train_per_person} images of each person are used for fitting and
              the other {d.test_per_person} are held out. A held-out image is labelled with the identity of its nearest
              training image in the chosen representation.
            </p>
            <Figure
              provenance="Computed"
              caption={
                <>
                  Held-out accuracy of nearest-neighbour recognition in the first <Tex>k</Tex> principal components (dots),
                  against raw pixels (dashed line). Mean over {d.splits} splits.
                </>
              }
            >
              <Plot
                ariaLabel="Accuracy against number of components"
                x={[0, 280]}
                y={[0, 1]}
                xTicks={[0, 50, 100, 150, 200, 250]}
                yTicks={[0, 0.25, 0.5, 0.75, 1]}
                xLabel="number of principal components k"
                yLabel="held-out accuracy"
                legend={false}
                hlines={[{ y: d.accuracy.pixels_1nn[0], label: "pixels" }]}
                series={[{ points: d.accuracy.pca_1nn.map(([k, m]) => [k, m] as [number, number]), color: "var(--accent)", width: 2, dots: true, dotR: 2.6 }]}
              />
            </Figure>
            <div className="overflow-x-auto mt-4">
              <table className="min-w-[460px] text-sm">
                <thead>
                  <tr className="text-faint text-left font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                    <th className="font-normal py-2 pr-8">representation</th>
                    <th className="font-normal py-2 text-right pr-8">held-out accuracy</th>
                    <th className="font-normal py-2 text-right">verification AUC</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {(
                    [
                      ["Raw pixels, nearest neighbour", d.accuracy.pixels_1nn, d.verification_auc.pixels],
                      [`Eigenfaces, nearest neighbour (k = ${d.verification_k} for AUC)`, d.accuracy.pca_1nn.find(([k]) => k === d.verification_k)?.slice(1) as MS, d.verification_auc.pca],
                      ["Fisherfaces, nearest neighbour", d.accuracy.fisher_1nn, d.verification_auc.fisher],
                      ["Eigenfaces (k = 100) + linear SVM", d.accuracy.pca100_svm, null],
                    ] as [string, MS | undefined, MS | null][]
                  ).map(([name, a, auc]) => (
                    <tr key={name} className="border-t border-line">
                      <td className="py-2 pr-8 font-sans text-muted">{name}</td>
                      <td className="py-2 pr-8 text-right">{a ? `${pct(a[0])} ± ${(100 * a[1]).toFixed(1)}` : "–"}</td>
                      <td className="py-2 text-right">{auc ? auc[0].toFixed(3) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5">
              Verification asks a different question: given two held-out photos, are they the same person? The AUC is
              the probability that a random same-person pair is closer than a random different-person pair. Fisherfaces
              choose directions that separate people rather than directions that vary most, which is the representation
              problem in one line: <Tex>{"\\max_W \\frac{|W^{\\top} S_B W|}{|W^{\\top} S_W W|}"}</Tex>, between-person
              spread over within-person spread.
            </p>
            <p>
              Every test photo is of someone seen in training. Recognising people never seen before is a harder problem
              and needs a different evaluation. Modern systems learn their representation with deep networks trained on
              millions of images, but the idea is the same: a space where distance means identity.
            </p>
          </Section>
        </>
      ) : (
        <Section n="04" title="Results">
          <p>
            The analysis script is written and tested, but the dataset couldn&apos;t be downloaded where this site was
            built, so it hasn&apos;t been run on the real images yet. No numbers are shown until it has been.
          </p>
          <Pending
            title="Run the face analysis"
            items={[
              "pip install -r analysis/vision/requirements.txt",
              "python analysis/vision/eigenfaces.py (downloads the dataset, about a minute)",
              "Commit public/data/vision.json; this page fills in automatically",
            ]}
          />
        </Section>
      )}

      <p className="text-sm text-faint mt-10">
        Full source: <a className="link" href={`${repo}/eigenfaces.py`}>analysis/vision/eigenfaces.py</a> (Python,
        scikit-learn), which writes the results this page reads.
      </p>
    </Page>
  );
}
