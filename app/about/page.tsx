import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Layout";
import { PageIntro, Section } from "@/components/Blocks";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <Page>
      <PageIntro eyebrow="About" title={site.name}>
        Final-year IB student. I want to study mathematics: the analysis underneath the models that physics, engineering
        and machine learning rely on, and the question of how far each one can be trusted.
      </PageIntro>

      <Section title="What I work on">
        <p>
          Most of my projects come back to one idea. A model that agrees with the data it was built from has not yet
          told you anything about the data it wasn&apos;t. My{" "}
          <Link className="link" href="/research/interpolation/">research on interpolation</Link> asks it of polynomials, the{" "}
          <Link className="link" href="/projects/meridian/">Meridian backtests</Link> ask it of portfolio risk, and the{" "}
          <Link className="link" href="/projects/gaussian-processes/">Gaussian process</Link> work makes the answer
          visible as uncertainty.
        </p>
        <p>
          I came to mathematics through physics. In IB Physics I found myself spending more time on derivations than on
          results, trying to see which conclusions came from the mathematics and which from the assumptions. A{" "}
          <Link className="link" href="/mentorship/">weekly mentorship</Link> with a machine-learning practitioner turned
          that habit toward probability and calculus.
        </p>
      </Section>

      <Section title="Outside the classroom">
        <ul>
          <li>
            <strong>Strength training.</strong> I have trained consistently since Grade 9, logging every session. It is
            where my interest in <Link className="link" href="/physics/biomechanics/">biomechanics</Link> came from.
          </li>
          <li>
            <strong>Badminton.</strong> I have played since I was six and trained with a coach from age fourteen.
            Thinking about a swing as angular velocity times radius changed how I play; there is a short{" "}
            <Link className="link" href="/physics/notes/">note</Link> on it.
          </li>
          <li>
            <strong>Teaching.</strong> <Link className="link" href="/community/tutoring/">Tutoring</Link> Grade 9–10
            mathematics, and building a coding and CAD curriculum for my school&apos;s{" "}
            <Link className="link" href="/community/engineering-club/">Engineering Club</Link>.
          </li>
          <li>
            <strong>Community.</strong> Volunteering with the{" "}
            <Link className="link" href="/community/vedic-sadhana/">Vedic Sadhana Foundation</Link> since Grade 10.
          </li>
        </ul>
      </Section>

      <Section title="Reading">
        <ul>
          <li>William Dunham, <em>Journey Through Genius: The Great Theorems of Mathematics</em>. Where the question of how Gauss could be sure about the 17-gon before drawing it started for me.</li>
          <li>L. N. Trefethen, <em>Approximation Theory and Approximation Practice</em>.</li>
          <li>C. E. Rasmussen and C. K. I. Williams, <em>Gaussian Processes for Machine Learning</em>.</li>
        </ul>
      </Section>

      <Section title="Elsewhere">
        <p>
          <a className="link" href={site.links.github} rel="noopener">GitHub</a>
          {site.links.email && (
            <>
              {" · "}
              <a className="link" href={`mailto:${site.links.email}`}>Email</a>
            </>
          )}
        </p>
      </Section>
    </Page>
  );
}
