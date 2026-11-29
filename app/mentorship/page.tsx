import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Layout";
import { Pending, PageIntro, Section } from "@/components/Blocks";
import { mentorLabel, site, showPending } from "@/content/site";

export const metadata: Metadata = { title: "Mentorship" };

const stages: { when: string; title: string; text: string; href?: string; link?: string }[] = [
  { when: "Start", title: "Looking for direction", text: "I was teaching myself from free university courses but couldn't tell what to learn first. I cold-emailed dozens of people working in machine learning and quantitative research, asking how their teams worked and where to begin. One replied and offered to meet weekly." },
  { when: "Stage 1", title: "Descriptive statistics, in a spreadsheet", text: "Before any code: three units of descriptive statistics, modelling data scientists' salaries in Excel. Adding work experience as a second variable changed the question from 'what is a degree worth?' to 'what is it worth for two people at the same point in their careers?'", href: "/projects/salary/", link: "Salary regression" },
  { when: "Stage 2", title: "Python, classification and regression", text: "Putting the statistics into code: classifying diabetes cases from clinical measurements and testing on patients the model never saw; estimating salaries while holding experience constant.", href: "/projects/diabetes/", link: "Diabetes classification" },
  { when: "Stage 3", title: "Representation", text: "Face recognition raised a different question: two photographs of the same person can differ more than photographs of two different people. What should a model compare?", href: "/projects/vision/", link: "Computer vision" },
  { when: "Stage 4", title: "Mathematical modelling", text: "Probability and calculus took over most of my time. A Gaussian process model of underground reserves, updated by Bayes' theorem as each well was drilled, made uncertainty something I could see.", href: "/projects/gaussian-processes/", link: "Gaussian processes" },
  { when: "Stage 5", title: "A problem from practice", text: "My mentor brought a problem from his work: how to tell whether two trading systems agree about a day's trades. Totals can match while records don't.", href: "/projects/reconciliation/", link: "Trade reconciliation" },
  { when: "Now", title: "Ongoing", text: "We still meet weekly. I now spend most sessions on a single step of a derivation or a few lines of an algorithm, working backwards until I understand why it belongs there." },
];

export default function Mentorship() {
  return (
    <Page>
      <PageIntro eyebrow="Mentorship · Grade 10 – present" title="Learning the mathematics under the models.">
        Since Grade 10 I have met weekly with {mentorLabel()} who designs machine-learning models and the feature
        engineering behind them. The progression below is what I learned, in order, with links to the work it led to.
      </PageIntro>
      {showPending && !site.mentor.confirmed && (
        <Pending title="Confirm your mentor's name spelling and that he's happy to be named. The live site shows only 'a Senior AI Specialist' until site.mentor.confirmed is true." />
      )}
      <Section title="Progression">
        <ol className="!list-none !pl-0 relative border-l border-line ml-1">
          {stages.map((s) => (
            <li key={s.title} className="pl-6 pb-10 relative">
              <span className="absolute -left-[4.5px] top-2 h-2 w-2 rounded-full bg-fg" />
              <div className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">{s.when}</div>
              <div className="font-serif text-xl mt-1">{s.title}</div>
              <p className="mt-2 text-muted">{s.text}</p>
              {s.href && <Link href={s.href} className="link text-sm mt-2 inline-block">{s.link} →</Link>}
            </li>
          ))}
        </ol>
        <Pending title="Add approximate dates for each stage (e.g. 'Grade 10, autumn')" />
      </Section>
    </Page>
  );
}
