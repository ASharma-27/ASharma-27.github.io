import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Code } from "@/components/Code";
import { Plot } from "@/components/Plot";
import Lazy3D from "@/components/three/Lazy3D";
import { bySlug } from "@/content/projects";
import { site, describe } from "@/content/site";

const p = bySlug("biomechanics");
export const metadata: Metadata = { title: "Computational anatomy", description: describe(p.summary) };

type M = { mtu: number; fiber_norm: number; ma_elbow: number; ma_shoulder: number };
type Row = Record<string, M> & { elbow?: number; shoulder?: number };
type D = {
  model: string;
  elbow_sweeps: Record<string, Row[]>;
  shoulder_sweep: Row[];
  params: Record<string, { optimal_fiber_length: number }>;
};

const COLORS = { TRIlong: "var(--accent)", TRIlat: "#e07a3f", TRImed: "#c9a227" };

export default function Biomechanics() {
  const d: D = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data/opensim_arm26.json"), "utf8"));
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main`;
  const sweep = (sd: string, m: string) => d.elbow_sweeps[sd].map((r) => [r.elbow!, (r[m] as M).fiber_norm] as [number, number]);
  const sh = d.shoulder_sweep;
  const longSh = sh.map((r) => [r.shoulder!, (r.TRIlong as M).fiber_norm] as [number, number]);
  const peak = sh.reduce((a, r) => ((r.TRIlong as M).mtu > (a.TRIlong as M).mtu ? r : a), sh[0]);
  const at = (sd: string, ed: number, m: string) => (d.elbow_sweeps[sd].find((r) => r.elbow === ed)![m] as M).fiber_norm;
  const shAt = (sd: number) => sh.find((r) => r.shoulder === sd)!.TRIlong as M;
  const maSign = sh.find((r) => (r.TRIlong as M).ma_shoulder > 0)!.shoulder!;
  const table: [string, number, number][] = [
    ["Pushdown (arm at side)", 0, 90],
    ["Arm forward (90°)", 90, 90],
    [`Long head's peak (${peak.shoulder}°)`, peak.shoulder!, 90],
    ["Overhead extension (180°)", 180, 90],
  ];
  const lenAt = (sd: number, m: string) => (sh.find((r) => r.shoulder === sd)![m] as M).fiber_norm;

  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="Motivation">
        <p>
          Lifters talk about the &ldquo;mind–muscle connection&rdquo;. I have trained consistently since Grade 9, and I
          wanted to take the phrase literally: to see the muscle I was supposed to be connecting to, and to understand
          why the same muscle seems to respond differently to exercises that look almost identical.
        </p>
        <p>
          The triceps is a good test case. Its three heads share a tendon at the elbow, but only the long head also
          crosses the shoulder: it starts on the scapula, the lateral and medial heads on the humerus. So shoulder
          position should change the long head&apos;s length and leave the other two alone. How much, and where is it
          longest?
        </p>
      </Section>

      <Section n="02" title="The model">
        <p>
          I answer that with OpenSim {d.model.replace(/^.*OpenSim (\d+\.\d+).*$/, "$1")}, the open-source musculoskeletal
          simulator from Stanford (Delp et al., 2007; Seth et al., 2018), and its published Arm26 model, derived from
          the upper-extremity model of Holzbaur, Murray and Delp (2005). Arm26 has two joints (shoulder flexion and
          elbow flexion), the model&apos;s own bone geometry, and six Hill-type muscles: the three triceps heads,
          both heads of biceps, and brachialis. Each muscle&apos;s path wraps around the bones, so its length and
          moment arm at any pose come from the anatomy, not from a sketch.
        </p>
        <Figure
          provenance="Computed"
          wide
          caption={
            <>
              The Arm26 model in your browser. Bones are OpenSim&apos;s meshes; for each pose, bone positions and muscle
              paths were computed by OpenSim. Select a muscle to see its fibre length relative to its optimal length at
              that pose.
            </>
          }
        >
          <Lazy3D
            kind="opensim"
            fallback={
              // eslint-disable-next-line @next/next/no-img-element
              <picture>
                <source srcSet="/images/biomechanics/opensim-arm26-dark.png" media="(prefers-color-scheme: dark)" />
                <img src="/images/biomechanics/opensim-arm26-light.png" alt="OpenSim Arm26 model: shoulder girdle, humerus, forearm and hand bones with the three triceps heads" className="w-full h-auto rounded-[3px]" />
              </picture>
            }
          />
        </Figure>
        <p>
          It is a reference model of a generic adult, not of my arm: scaling it to my own segment lengths is the next
          step. For every pose the script sets the joint angles, activates each muscle fully, and solves for the fibre
          length at which the muscle and tendon forces balance:
        </p>
        <Code file="tools/opensim/arm26_analysis.py" region="measure" caption="OpenSim API calls behind every number on this page." />
      </Section>

      <Section n="03" title="Results">
        <Figure
          provenance="Computed"
          caption={
            <>
              Fibre length relative to optimal (1.0 = the length of maximum force) against elbow flexion. The long head
              is drawn at three shoulder angles; the lateral and medial heads give the same curve at every shoulder angle,
              because they don&apos;t cross the shoulder.
            </>
          }
        >
          <Plot
            ariaLabel="Normalised fibre length against elbow flexion"
            x={[0, 130]}
            y={[0.4, 2.4]}
            xTicks={[0, 30, 60, 90, 120]}
            yTicks={[0.5, 1, 1.5, 2]}
            xLabel="elbow flexion (°)"
            yLabel="fibre length / optimal"
            hlines={[{ y: 1 }]}
            series={[
              { points: sweep("0", "TRIlong"), color: COLORS.TRIlong, width: 1.4, dash: "5 4", label: "long head, shoulder 0°" },
              { points: sweep("90", "TRIlong"), color: COLORS.TRIlong, width: 2.4, label: "long head, shoulder 90°" },
              { points: sweep("180", "TRIlong"), color: COLORS.TRIlong, width: 1.4, dash: "1 3", label: "long head, shoulder 180°" },
              { points: sweep("0", "TRIlat"), color: COLORS.TRIlat, width: 2, label: "lateral head (any shoulder angle)" },
              { points: sweep("0", "TRImed"), color: COLORS.TRImed, width: 2, label: "medial head (any shoulder angle)" },
            ]}
          />
        </Figure>
        <p>
          Bending the elbow stretches all three heads. Raising the arm stretches only the long head: at 90° of elbow
          flexion its fibres go from {at("0", 90, "TRIlong").toFixed(2)} of optimal with the arm at the side to{" "}
          {at("90", 90, "TRIlong").toFixed(2)} with the arm raised forward, while the lateral head stays at{" "}
          {at("0", 90, "TRIlat").toFixed(2)} throughout.
        </p>
        <Figure
          provenance="Computed"
          caption={
            <>
              Long head against shoulder flexion, elbow at 90°. Its length peaks near {peak.shoulder}° and falls again
              towards full overhead, where its shoulder moment arm changes sign (from about {maSign}°).
            </>
          }
        >
          <Plot
            ariaLabel="Long head against shoulder flexion"
            x={[-30, 180]}
            y={[1, 1.8]}
            xTicks={[-30, 0, 30, 60, 90, 120, 150, 180]}
            yTicks={[1, 1.2, 1.4, 1.6, 1.8]}
            xLabel="shoulder flexion (°)"
            yLabel="fibre length / optimal"
            legend={false}
            series={[{ points: longSh, color: COLORS.TRIlong, width: 2.4, dots: false }]}
          />
        </Figure>
        <div className="overflow-x-auto">
          <table className="min-w-[520px] w-full text-sm">
            <thead>
              <tr className="text-faint text-left font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2">position (elbow 90°)</th>
                <th className="font-normal py-2 text-right">long head</th>
                <th className="font-normal py-2 text-right">lateral head</th>
                <th className="font-normal py-2 text-right">medial head</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {table.map(([name, sd]) => (
                <tr key={name} className="border-t border-line">
                  <td className="py-2 font-sans text-muted">{name}</td>
                  <td className="py-2 text-right">{lenAt(sd, "TRIlong").toFixed(2)}</td>
                  <td className="py-2 text-right">{lenAt(sd, "TRIlat").toFixed(2)}</td>
                  <td className="py-2 text-right">{lenAt(sd, "TRImed").toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5">
          The surprise is the last row. I expected the long head to be longest fully overhead; in the model it is
          longest at about {peak.shoulder}° of shoulder flexion and {((1 - shAt(180).mtu / shAt(peak.shoulder!).mtu) * 100).toFixed(0)}%
          shorter at 180°. That is partly real geometry (past a point, raising the arm moves the humerus back toward the
          long head&apos;s origin) and partly a limit of the model: Arm26&apos;s scapula is fixed, whereas a real
          scapula rotates upward as the arm goes overhead, and the model moves in one plane only, without the shoulder
          rotation and abduction that also change long-head length. The overhead range is where this model is least
          trustworthy, which is exactly where the training question lives.
        </p>
        <p>
          The numbers are geometric: muscle length at full activation in a generic adult, with OpenSim&apos;s default
          muscle parameters. They say where a muscle works on its length–tension curve, not how much it will grow.
        </p>
        <Code file="tools/opensim/arm26_analysis.py" region="sweep" caption="The sweeps behind the two graphs." />
      </Section>

      <Section n="04" title="From model to training">
        <p>
          The model makes a testable prediction: overhead extensions load the long head at a longer length than
          pushdowns. Research supports a version of it. In a 12-week study of untrained adults, each arm trained in one
          position, overhead elbow extensions produced substantially greater triceps growth than the same exercise with
          the arm at the side (Maeo et al., 2023).
        </p>
        <p>
          I built my triceps work around that: a heavier pushdown set first, then overhead extensions lowered over three
          to four seconds, finishing with partial reps in the most stretched part of the range. I log each session with
          a 1–5 score for rep quality, and change the plan only when the log gives a reason. One study of untrained
          participants is evidence, not a law, and my log is a sample of one with no control: it guides my training
          without proving anything.
        </p>
      </Section>

      <Section n="05" title="Blender model">
        <p>
          Before OpenSim, I built a 3D model of my own arm in Blender, scaling the bones to measurements of my arm and
          sculpting the three triceps heads onto their attachment regions. Its geometry is sculpted rather than
          simulated, so it shows attachments and poses but computes nothing.
        </p>
        <Pending
          title="Add the Blender model"
          items={[
            "Renders (front, side, overhead pose) to public/images/biomechanics/",
            "Or a decimated .glb (under ~5 MB) for an interactive viewer",
          ]}
        />
      </Section>

      <p className="text-sm text-faint mt-10">
        Full source: <a className="link" href={`${repo}/tools/opensim/arm26_analysis.py`}>tools/opensim/arm26_analysis.py</a>.
        Model and bone geometry: Arm26 from the opensim-models repository (Apache 2.0).
      </p>
    </Page>
  );
}
