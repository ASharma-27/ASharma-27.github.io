import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Pending, ProjectHeader, Section } from "@/components/Blocks";
import Lazy3D from "@/components/three/Lazy3D";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { media } from "@/content/media";
import { showPending, describe } from "@/content/site";

const p = bySlug("rocketry");
export const metadata: Metadata = { title: "Model rocketry", description: describe(p.summary) };

const specs: [string, string][] = [
  ["Configuration", "Single stage"],
  ["Motor", "Commercial C-class (5–10 N s total impulse)"],
  ["Airframe", "Lightweight cylindrical airframe"],
  ["Nose cone", "White ogive"],
  ["Fins", "Four balsa fins, sanded thin"],
  ["Motor mount", "Reinforced, to protect the airframe from the exhaust"],
  ["Recovery", "Deployed by the motor's ejection charge"],
  ["Completed", "June 2026"],
];

export default function Rocketry() {
  const [hero, ...rest] = media.rocketry;
  return (
    <Page>
      <ProjectHeader p={p} />

      <section className="py-12 border-b border-line">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start">
          {hero && hero.type === "image" && (
            <figure className="m-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero.src} alt={hero.alt} className="w-full h-auto rounded-[3px] border border-line" />
              <figcaption className="mt-2 text-sm text-muted">
                {hero.date && <span className="font-mono text-faint mr-2">{hero.date}</span>}
                {hero.caption}
              </figcaption>
            </figure>
          )}
          <div>
            <div className="font-mono text-[0.72rem] text-faint">01</div>
            <h2 className="mt-1 font-serif text-[1.45rem] tracking-tight">The build</h2>
            <p className="mt-4 text-muted leading-relaxed">
              After watching a SpaceX booster land upright, I wanted to build something that flew myself. This was an
              independent project in Grade 11: a single-stage model rocket designed for height from its mass, the
              motor&apos;s thrust curve and an estimate of drag, then flown to see how the prediction held up.
            </p>
            <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 py-2.5">
                  <dt className="font-mono text-[0.72rem] uppercase tracking-[0.1em] text-faint pt-0.5">{k}</dt>
                  <dd className="m-0">{v}</dd>
                </div>
              ))}
            </dl>
            <Pending title="Confirm build details" items={["Motor designation (e.g. C6-5)", "Total mass and length", "Your original height calculation"]} />
          </div>
        </div>
      </section>

      <Section n="02" title="Exterior model">
        <Figure
          provenance="Illustrative"
          caption={<>A 3D exterior model of the rocket, built from the photograph: ogive nose cone, airframe, four fins and launch lug. Proportions are estimated from the photo, not measured. Drag to rotate.</>}
        >
          <Lazy3D
            kind="rocket"
            fallback={
              <picture>
                <source srcSet="/images/rocketry/render-dark.png" media="(prefers-color-scheme: dark)" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/rocketry/render-light.png" alt="3D exterior render of the rocket" className="w-full max-w-xl mx-auto h-auto block" />
              </picture>
            }
          />
        </Figure>
      </Section>

      <Section n="03" title="Launch day">
        {rest.length ? (
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 !max-w-none">
            {rest.map((m, i) =>
              m.type === "image" ? (
                <figure key={i} className="m-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.src} alt={m.alt} loading="lazy" className="w-full aspect-[3/4] object-cover rounded-[3px] border border-line" />
                  <figcaption className="mt-2 text-sm text-muted">{m.caption}</figcaption>
                </figure>
              ) : null,
            )}
          </div>
        ) : null}
        <Pending title="Launch video" items={["Add the video to public/video/rocketry/ (or a YouTube ID) and list it in content/media.ts"]} />
      </Section>

      <Section n="04" title="The physics of a flight">
        <div className="grid gap-6 sm:grid-cols-2 !max-w-none mt-2">
          <div className="rounded-[3px] border border-line bg-panel p-5">
            <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-accent">Thrust</div>
            <p className="mt-2 text-[0.95rem]">
              The motor expels hot gas downward; by Newton&apos;s third law the gas pushes the rocket up. The motor
              letter fixes its total impulse, the area under the thrust–time curve:
            </p>
            <Tex block>{"I = \\int F(t)\\,dt, \\qquad \\text{C: } 5 < I \\le 10\\ \\text{N s}."}</Tex>
          </div>
          <div className="rounded-[3px] border border-line bg-panel p-5">
            <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-accent">Boost and coast</div>
            <p className="mt-2 text-[0.95rem]">
              During the burn the net upward force is thrust minus weight minus drag, and drag grows with the square of
              speed. After burnout the rocket coasts to apogee, slowed by gravity and drag, before the ejection charge
              fires.
            </p>
            <Tex block>{"m\\dot v = F - mg - \\tfrac12 \\rho C_d A v^2"}</Tex>
          </div>
          <div className="rounded-[3px] border border-line bg-panel p-5">
            <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-accent">Stability</div>
            <p className="mt-2 text-[0.95rem]">
              A rocket flies straight if its centre of pressure sits behind its centre of mass: if it tilts, the fins
              produce a restoring torque. That is why the fins go at the back, and why nose weight buys stability at the
              cost of height.
            </p>
          </div>
          <div className="rounded-[3px] border border-line bg-panel p-5">
            <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-accent">Why landing is harder</div>
            <p className="mt-2 text-[0.95rem]">
              My rocket only had to go up. A booster that lands must control its descent: grid fins steer it, and the
              landing burn must start so that speed and height reach zero together. That is a control problem, not just
              a dynamics problem.
            </p>
          </div>
        </div>
      </Section>

      {showPending && (
        <Section n="05" title="Reflections">
          <Pending title="Your own reflection" items={["How the flight compared with your calculation", "What you would change in a second rocket"]} />
        </Section>
      )}
    </Page>
  );
}
