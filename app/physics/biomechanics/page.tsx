import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Note, Pending, ProjectHeader, References, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import ArmSketch from "@/components/ArmSketch";
import { Art } from "@/components/Art";
import Lazy3D from "@/components/three/Lazy3D";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";

const p = bySlug("biomechanics");
export const metadata: Metadata = { title: "Computational anatomy", description: p.summary };

/** Reads OpenSim output if it has been committed; otherwise returns null. */
function loadOpenSim() {
  const f = path.join(process.cwd(), "public/data/opensim/arm26_muscle_lengths.csv");
  if (!fs.existsSync(f)) return null;
  const [head, ...rows] = fs.readFileSync(f, "utf8").trim().split(/\r?\n/);
  const cols = head.split(",");
  const data = rows.map((r) => r.split(",").map(Number));
  const ci = (n: string) => cols.indexOf(n);
  const elbows = Array.from(new Set(data.map((r) => r[ci("elbow_flex_deg")])));
  const e90 = elbows.reduce((a, b) => (Math.abs(b - 90) < Math.abs(a - 90) ? b : a), elbows[0]);
  const at = data.filter((r) => r[ci("elbow_flex_deg")] === e90);
  const series = (m: string) => at.map((r) => [r[ci("shoulder_elev_deg")], r[ci(`${m}_length_m`)] * 100] as [number, number]);
  return { e90, long: series("TRIlong"), lat: series("TRIlat"), med: series("TRImed") };
}

export default function Biomechanics() {
  const os = loadOpenSim();
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main`;
  const all = os ? [...os.long, ...os.lat, ...os.med].map(([, v]) => v) : [];
  return (
    <Page>
      <ProjectHeader p={p}>
        <p className="mt-6 text-sm text-muted max-w-[68ch]">
          An educational biomechanics project. It is not medical advice, and it is not a clinically validated or
          personalised training model.
        </p>
      </ProjectHeader>

      <Section n="01" title="Motivation">
        <p>
          Lifters talk about the &ldquo;mind–muscle connection&rdquo;. I have trained consistently since Grade 9, and I
          wanted to take the phrase literally: to see the muscle I was supposed to be connecting to, and to understand
          why the same muscle seems to respond differently to exercises that look almost identical.
        </p>
        <p>
          The triceps is a good test case. It has three heads with a shared tendon at the elbow, but only one of them,
          the long head, also crosses the shoulder. That anatomical fact has a geometric consequence that can be
          modelled.
        </p>
      </Section>

      <Section n="02" title="Joint position and muscle length">
        <p>
          A muscle&apos;s length is set by the positions of its two attachments, and so by every joint it crosses. The
          lateral and medial heads start on the humerus. Only the elbow changes their length. The long head starts on
          the scapula, below the shoulder joint, so raising the arm overhead stretches it further for the same elbow
          angle. Pushdowns with the arm at the side train it at a shorter length; overhead extensions train it
          lengthened.
        </p>
        <Figure
          provenance="Illustrative"
          wide
          caption={
            <>
              A deliberately simple geometric sketch to build intuition: straight-line paths between assumed attachment
              points, plus a fixed wrap around the elbow. The dimensions are round numbers, not measurements, and this is{" "}
              <strong>not</strong> an OpenSim result. It shows the qualitative point only: raising the shoulder
              lengthens the long head, and leaves the other two heads unchanged.
            </>
          }
        >
          <ArmSketch />
        </Figure>
      </Section>

      <Section n="03" title="Musculoskeletal model (OpenSim)">
        <p>
          For real numbers, I use OpenSim, open-source software for musculoskeletal simulation [1, 2], with the
          published Arm26 model. Arm26 is a planar shoulder–elbow model with three triceps heads and three elbow
          flexors, derived from the upper-extremity model of Holzbaur, Murray and Delp [3]. It is a{" "}
          <strong>reference model</strong> of a generic adult, not of my arm.
        </p>
        {os ? (
          <Figure
            provenance="Computed"
            caption={
              <>
                Triceps muscle–tendon length against shoulder elevation in the Arm26 reference model, elbow at{" "}
                {os.e90}°. Computed with OpenSim by{" "}
                <a className="link" href={`${repo}/tools/opensim/triceps_lengths.py`}>tools/opensim/triceps_lengths.py</a>.
              </>
            }
          >
            <Plot
              ariaLabel="OpenSim triceps lengths"
              x={[Math.min(...os.long.map((d) => d[0])), Math.max(...os.long.map((d) => d[0]))]}
              y={[Math.min(...all) * 0.98, Math.max(...all) * 1.02]}
              xLabel="shoulder elevation (°)"
              yLabel="length (cm)"
              series={[
                { points: os.long, color: "var(--accent)", width: 2, label: "TRIlong" },
                { points: os.lat, color: "var(--plot-3)", label: "TRIlat" },
                { points: os.med, color: "var(--faint)", label: "TRImed" },
              ]}
            />
          </Figure>
        ) : (
          <Pending title="OpenSim results not yet generated">
            OpenSim could not be run where this site was built, so no model output is shown. The workflow is ready:{" "}
            <code>tools/opensim/triceps_lengths.py</code> writes <code>public/data/opensim/arm26_muscle_lengths.csv</code>.
            This page plots it automatically once the file is committed. Model screenshots go in{" "}
            <code>public/images/biomechanics/</code>.
          </Pending>
        )}
        <p>
          What a model like this can study: muscle–tendon length and moment arm at any joint angle, and how they change
          across an exercise&apos;s range of motion. What it cannot tell you: how much a muscle will grow, which depends on
          load, effort, recovery and the individual.
        </p>
      </Section>

      <Section n="04" title="Blender model">
        <p>
          Before OpenSim, I built a 3-D model of my own arm in Blender. I scaled the scapula, humerus and forearm bones
          to measurements of my arm, then sculpted the three triceps heads onto their attachment regions using anatomy
          references. It is an illustrative model: its geometry is sculpted, not simulated. It is useful for seeing
          attachments and posing the arm, not for computing forces.
        </p>
        <Figure
          provenance="Illustrative"
          wide
          caption={<>An interactive 3D version of the geometric sketch, built for this page with three.js: bones, and the three triceps heads as separate layers. Same assumed dimensions as Section 02; it is a teaching model, distinct from both the Blender sculpt and OpenSim&apos;s scientifically derived geometry.</>}
        >
          <Lazy3D kind="arm" fallback={<div className="max-w-md mx-auto"><Art kind="arm" /></div>} />
        </Figure>
        <Pending
          title="Add the Blender model"
          items={[
            "Export renders (front, side, overhead pose) to public/images/biomechanics/",
            "Optionally export a decimated .glb (under ~5 MB) for an interactive viewer with layer toggles",
            "Keep it labelled as a sculpted illustration, separate from OpenSim output",
          ]}
        />
      </Section>

      <Section n="05" title="From model to training">
        <p>
          The model gave me a hypothesis: if the long head is longest with the arm overhead, overhead extensions should
          load it in a lengthened position that pushdowns do not. Research supports a version of this. In a 12-week
          study of untrained adults, each arm trained in one position, overhead elbow extensions produced substantially
          greater triceps growth than the same exercise with the arm at the side [4].
        </p>
        <p>
          I built my triceps work around that: a heavier pushdown set first, then overhead extensions lowered over three
          to four seconds, finishing with partial reps in the most stretched part of the range. I log each session with
          a 1–5 score for rep quality, and change the plan only when the log gives a reason.
        </p>
        <Note label="Caution">
          One study of untrained participants is evidence, not a law. My own log is a sample of one with no control. It
          guides my training; it doesn&apos;t prove anything.
        </Note>
      </Section>

      <Section n="06" title="Assumptions and limitations">
        <ul>
          <li>The reference model represents a generic adult. A personalised model needs real segment measurements and a calibrated scaling step, and has not been done.</li>
          <li>Muscle length is a geometric quantity. Hypertrophy depends on many factors the model doesn&apos;t include.</li>
          <li>Arm26 is planar: it ignores shoulder rotation and abduction, which also change long-head length.</li>
          <li>The sketch in Section 02 ignores wrapping around the humeral head and uses invented dimensions.</li>
        </ul>
      </Section>

      <Section n="07" title="References">
        <References
          items={[
            <>S. L. Delp et al., &ldquo;OpenSim: open-source software to create and analyze dynamic simulations of movement,&rdquo; <em>IEEE Transactions on Biomedical Engineering</em> 54(11), 1940–1950, 2007.</>,
            <>A. Seth et al., &ldquo;OpenSim: simulating musculoskeletal dynamics and neuromuscular control to study human and animal movement,&rdquo; <em>PLoS Computational Biology</em> 14(7), e1006223, 2018.</>,
            <>K. R. S. Holzbaur, W. M. Murray and S. L. Delp, &ldquo;A model of the upper extremity for simulating musculoskeletal surgery and analyzing neuromuscular control,&rdquo; <em>Annals of Biomedical Engineering</em> 33(6), 829–840, 2005.</>,
            <>S. Maeo et al., &ldquo;Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position,&rdquo; <em>European Journal of Sport Science</em> 23(7), 1240–1250, 2023.</>,
          ]}
        />
      </Section>
    </Page>
  );
}
