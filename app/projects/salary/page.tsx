import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Note, ProjectHeader, Section } from "@/components/Blocks";
import { bySlug } from "@/content/projects";

const p = bySlug("salary");
export const metadata: Metadata = { title: "Salary regression", description: p.summary };

export default function Salary() {
  return (
    <Page>
      <ProjectHeader p={p} />
      <Section n="01" title="Question">
        <p>
          My mentorship began here, in a spreadsheet, before any code: modelling data scientists&apos; salaries against
          education. Adding work experience as a second variable changed the question from &ldquo;what is a degree
          worth?&rdquo; to &ldquo;what is it worth for two people at the same point in their careers?&rdquo;
        </p>
        <p>
          In regression terms, that is the difference between a marginal comparison and a conditional one: the
          coefficient on education in a model that also contains experience.
        </p>
        <Note>
          Observational data can show how salaries differ between groups after accounting for experience. It cannot
          show what a degree <em>causes</em>, because people who choose different degrees differ in other ways too.
        </Note>
      </Section>
      <Section n="02" title="Planned write-up">
        <ul>
          <li>Exploratory analysis and the original spreadsheet version.</li>
          <li>Regression with and without experience, and how the education coefficient changes.</li>
          <li>Diagnostics (residuals, heteroscedasticity, log salary) and out-of-sample evaluation.</li>
        </ul>
      </Section>
    </Page>
  );
}
