import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Pending, ProjectHeader, References, Section } from "@/components/Blocks";
import { Gallery } from "@/components/Gallery";
import { Art } from "@/components/Art";
import Lazy3D from "@/components/three/Lazy3D";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { media } from "@/content/media";

const p = bySlug("rocketry");
export const metadata: Metadata = { title: "Model rocketry", description: p.summary };

export default function Rocketry() {
  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="Background">
        <p>
          After watching a SpaceX booster land upright, I wanted to build something that flew myself. This was an
          independent project in Grade 11 (finished by June 2026): a single-stage model rocket on a commercial C-class motor. I designed it
          for height using its mass, the motor&apos;s thrust curve and an estimate of drag, then compared what I expected
          with what it did.
        </p>
        <ul>
          <li>A cardboard body tube with a white ogive nose cone.</li>
          <li>Balsa fins, sanded thin to save weight.</li>
          <li>A reinforced motor mount, so the exhaust wouldn&apos;t scorch the body tube.</li>
          <li>Recovery handled by the motor&apos;s ejection charge.</li>
        </ul>
        <Pending title="Confirm build details" items={["Motor designation (e.g. C6-5)", "Total mass", "Your original calculation"]} />
      </Section>

      <Section n="02" title="Gallery">
        {media.rocketry.length ? (
          <Gallery id="rocketry" />
        ) : (
          <Pending title="Photos and launch video" items={["Add files to public/images/rocketry/ and public/video/rocketry/", "List them in content/media.ts with dates and captions"]} />
        )}
        <Figure
          provenance="Illustrative"
          caption={<>Exterior 3D rendering based on the bench photograph above: white ogive nose cone, cardboard body tube, balsa fins and launch lug. Proportions are estimated from the photo, not measured,. For presentation only; not an engineering drawing.</>}
        >
          <Lazy3D kind="rocket" fallback={<div className="max-w-sm mx-auto"><Art kind="rocket" /></div>} />
        </Figure>
      </Section>

      <Section n="03" title="The physics of flight">
        <p>
          <strong>Thrust.</strong> The motor expels hot gas downward at high speed. By Newton&apos;s third law the gas
          pushes the rocket up; equivalently, the momentum carried away by the exhaust is gained by the rocket. The
          motor letter gives its total impulse, the area under the thrust–time curve:
        </p>
        <Tex block>{"I = \\int F(t)\\,dt, \\qquad \\text{class C: } 5.01 < I \\le 10\\ \\text{N s}."}</Tex>
        <p>
          <strong>Boost and coast.</strong> During the burn, the net force is <Tex>{"F - mg - D"}</Tex>, where drag{" "}
          <Tex>{"D = \\tfrac12 \\rho C_d A v^2"}</Tex> grows with the square of speed. After burnout the rocket coasts
          upward, slowed by both gravity and drag, until it reaches apogee. A delay charge then fires to deploy the
          recovery system.
        </p>
        <p>
          <strong>Stability.</strong> A rocket flies straight if its centre of pressure sits behind its centre of mass:
          if it tilts, the fins then produce a restoring torque. This is why fins go at the back, and why adding nose
          weight improves stability at the cost of height.
        </p>
        <p>
          <strong>Why landing is harder.</strong> My rocket only had to go up. A booster that lands must control its
          descent: grid fins steer it as it falls, and the landing burn has to start at the right moment so that speed
          and height reach zero together. That is a control problem, not just a dynamics problem.
        </p>
      </Section>

      <Section n="04" title="Reflections">
        <Pending title="Your own reflection" items={["How the flight compared with your calculation", "What you would change in a second rocket"]} />
      </Section>

      <Section n="05" title="References">
        <References
          items={[
            <>National Association of Rocketry, model rocket motor classification (total impulse classes), <a className="link" href="https://www.nar.org/" rel="noopener">nar.org</a>.</>,
            <>NASA Glenn Research Center, &ldquo;Beginner&apos;s Guide to Rockets&rdquo;.</>,
          ]}
        />
      </Section>
    </Page>
  );
}
