import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, ProjectHeader, Section } from "@/components/Blocks";
import { Tex } from "@/components/Tex";
import KeplerDemo from "@/components/KeplerDemo";
import { bySlug } from "@/content/projects";

const p = bySlug("notes");
export const metadata: Metadata = { title: "Notes on mathematical physics", description: p.summary };

export default function Notes() {
  return (
    <Page>
      <ProjectHeader p={p}>
        <p className="mt-6 text-sm text-muted max-w-[68ch]">
          Short explanatory notes written for this site, on questions that came up in my own study. They are
          explanations of known results, not original research.
        </p>
      </ProjectHeader>

      <Section n="01" title="How did area get into gravity?">
        <p>
          Kepler&apos;s second law says that the line from the Sun to a planet sweeps out equal areas in equal times. It
          reads like a strange fact about geometry. It is really a fact about the <em>direction</em> of the force.
        </p>
        <p>
          In a short time <Tex>{"dt"}</Tex>, the planet at position <Tex>{"\\mathbf r"}</Tex> moves by{" "}
          <Tex>{"\\mathbf v\\,dt"}</Tex>, sweeping a thin triangle of area
        </p>
        <Tex block>{"dA = \\tfrac12 \\lvert \\mathbf r \\times \\mathbf v \\rvert\\, dt \\quad\\Longrightarrow\\quad \\frac{dA}{dt} = \\frac{\\lvert \\mathbf L \\rvert}{2m}, \\qquad \\mathbf L = m\\,\\mathbf r \\times \\mathbf v ."}</Tex>
        <p>So equal areas in equal times is the same statement as constant angular momentum. And</p>
        <Tex block>{"\\frac{d\\mathbf L}{dt} = m\\,\\mathbf v \\times \\mathbf v + \\mathbf r \\times \\mathbf F = \\mathbf r \\times \\mathbf F ,"}</Tex>
        <p>
          which is zero whenever the force points along <Tex>{"\\mathbf r"}</Tex>, towards or away from the Sun. The
          law needs nothing about the inverse square, only that gravity is a <em>central</em> force. That is
          Newton&apos;s geometric argument in modern notation: which conclusions come from which assumptions.
        </p>
        <Figure provenance="Interactive" caption={<>Orbit computed by solving Kepler&apos;s equation <Tex>{"M = E - e\\sin E"}</Tex> numerically. Wedge areas are integrated numerically to check the law.</>}>
          <KeplerDemo />
        </Figure>
      </Section>

      <Section n="02" title="Angular velocity, from a stopper to a racket">
        <p>
          A classic school experiment whirls a rubber stopper on a string in a horizontal circle. Time ten revolutions
          to find the period <Tex>{"T"}</Tex>, and the angular velocity and speed follow:
        </p>
        <Tex block>{"\\omega = \\frac{2\\pi}{T}, \\qquad v = \\omega r, \\qquad a = \\frac{v^2}{r} = \\omega^2 r ."}</Tex>
        <p>
          The speed depends on two things you can control separately: how fast you turn (<Tex>{"\\omega"}</Tex>) and
          how far from the axis the object is (<Tex>{"r"}</Tex>). Keep the rhythm and lengthen the string, and the
          stopper goes faster.
        </p>
        <p>
          A racket swing works the same way. A forehand swings from the shoulder on a long radius, so it can reach a
          high head speed with a moderate angular velocity. A backhand turns about a shorter radius, so the same head
          speed needs a higher angular velocity, which is what a wrist snap supplies. And because <Tex>{"v=\\omega r"}</Tex>{" "}
          holds at every instant, <em>when</em> the peak angular velocity occurs matters as much as how big it is.
        </p>
      </Section>
    </Page>
  );
}
