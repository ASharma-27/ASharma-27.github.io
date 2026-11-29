import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { ButtonLink, Figure, Note, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";
import { sample } from "@/lib/num/interp";

const p = bySlug("tutoring");
export const metadata: Metadata = { title: "Mathematics tutoring", description: p.summary };

export default function Tutoring() {
  const f = (x: number) => x ** 3 - 3 * x;
  return (
    <Page>
      <ProjectHeader p={p}>
        <div className="mt-8">
          {site.links.tutoring ? (
            <ButtonLink href={site.links.tutoring}>Visit the tutoring website</ButtonLink>
          ) : (
            <Pending title="Add the tutoring website link in content/site.ts to show the button" />
          )}
        </div>
      </ProjectHeader>

      <Section n="01" title="Why I started">
        <p>
          After taking Grade 11 mathematics a year early, I started an independent tutoring practice for Grade 9 and
          10 students, focused on functions and polynomials. I built a website so families could see what I offered
          and contact me directly, and I found my own students.
        </p>
        <p>
          The reason was the kind of lesson I had wanted myself: not another list of techniques, but the reason a
          technique works, so a student can recognise when to use it in a problem they haven&apos;t seen.
        </p>
      </Section>

      <Section n="02" title="Approach">
        <ul>
          <li><strong>Find the actual gap.</strong> A wrong answer in a polynomial question is often a misunderstanding about functions, or about algebra, from two years earlier. The first session is diagnostic.</li>
          <li><strong>Plan the lesson around that gap,</strong> not around the next chapter of the textbook.</li>
          <li><strong>Multiple representations.</strong> The same question as an equation, a table and a graph. Students who are stuck in one can often see the answer in another.</li>
          <li><strong>Check with a new problem,</strong> not a repeat of the one we worked through.</li>
        </ul>
      </Section>

      <Section n="03" title="Sample resources">
        <Note label="New">These worked examples were written for this site in the style of my lessons. They are not copies of materials I used with students.</Note>

        <h3 className="font-serif text-lg mt-8 mb-2">1 · Counting roots with a moving line</h3>
        <p>
          <strong>Problem.</strong> For which values of <Tex>{"c"}</Tex> does <Tex>{"x^3 - 3x = c"}</Tex> have three
          real solutions?
        </p>
        <p>
          <strong>Idea.</strong> Don&apos;t solve the cubic. Solutions are where the curve <Tex>{"y = x^3-3x"}</Tex> meets
          the horizontal line <Tex>{"y=c"}</Tex>. Slide the line up and down and count crossings. The count can only
          change when the line passes a turning point.
        </p>
        <p>
          <strong>Turning points.</strong> <Tex>{"y' = 3x^2 - 3 = 0"}</Tex> at <Tex>{"x=\\pm1"}</Tex>, where{" "}
          <Tex>{"y = \\mp 2"}</Tex>. So there are three solutions for <Tex>{"-2<c<2"}</Tex>, two at{" "}
          <Tex>{"c=\\pm2"}</Tex>, and one otherwise.
        </p>
        <Figure provenance="Computed" caption={<>The curve <Tex>{"y=x^3-3x"}</Tex> with the lines <Tex>{"y=1"}</Tex> (three crossings) and <Tex>{"y=2"}</Tex> (touching at a turning point).</>}>
          <Plot
            ariaLabel="Cubic with horizontal lines"
            x={[-2.4, 2.4]}
            y={[-4, 4]}
            xTicks={[-2, -1, 0, 1, 2]}
            yTicks={[-4, -2, 0, 2, 4]}
            series={[
              { points: sample(f, 300, -2.4, 2.4), color: "var(--plot-1)", width: 1.8, label: "y = x³ − 3x" },
              { points: [[-2.4, 1], [2.4, 1]], color: "var(--accent)", dash: "4 3", label: "y = 1" },
              { points: [[-2.4, 2], [2.4, 2]], color: "var(--plot-3)", dash: "4 3", label: "y = 2" },
            ]}
          />
        </Figure>

        <h3 className="font-serif text-lg mt-10 mb-2">2 · Transformations as a sequence of moves</h3>
        <p>
          <strong>Problem.</strong> Starting from <Tex>{"y=f(x)"}</Tex>, describe the graph of{" "}
          <Tex>{"y = 2f(3(x-1)) + 4"}</Tex>.
        </p>
        <p>
          <strong>Idea.</strong> Changes <em>inside</em> the brackets act on <Tex>{"x"}</Tex>, and they act in reverse:
          to get the same output, the new input must be smaller by a factor of 3, so the graph is compressed
          horizontally by 3, then shifted right by 1. Changes <em>outside</em> act on <Tex>{"y"}</Tex> as written:
          stretch vertically by 2, then shift up 4. A point <Tex>{"(a,b)"}</Tex> on the original lands at{" "}
          <Tex>{"\\left(\\tfrac{a}{3}+1,\\ 2b+4\\right)"}</Tex>. Checking one point is the fastest way to catch a mistake
          in the order.
        </p>

        <h3 className="font-serif text-lg mt-10 mb-2">3 · Why the remainder theorem works</h3>
        <p>
          Dividing a polynomial <Tex>{"p(x)"}</Tex> by <Tex>{"x-a"}</Tex> gives <Tex>{"p(x) = (x-a)\\,q(x) + r"}</Tex>{" "}
          with <Tex>{"r"}</Tex> a constant, because the remainder has lower degree than <Tex>{"x-a"}</Tex>. Substitute{" "}
          <Tex>{"x=a"}</Tex>: the first term vanishes, leaving <Tex>{"p(a)=r"}</Tex>. No long division needed, and the
          factor theorem (<Tex>{"p(a)=0 \\iff (x-a)"}</Tex> is a factor) comes for free.
        </p>
        <Pending title="Optional: add worksheets you actually used (as PDFs in public/resources/tutoring/)" />
      </Section>
    </Page>
  );
}
