import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Layout";
import { PageIntro } from "@/components/Blocks";
import { ProjectGrid } from "@/components/Cards";

export const metadata: Metadata = { title: "Computational projects" };

export default function Projects() {
  return (
    <Page>
      <PageIntro eyebrow="Computational projects" title="Models, and how to check them.">
        Statistical modelling, machine learning and data work. Most of it began in a weekly{" "}
        <Link href="/mentorship/" className="link">mentorship</Link>; some is newer. Each project states its question, its
        evaluation and its limitations. Newly built versions are labelled as such.
      </PageIntro>
      <ProjectGrid section="computational" />
    </Page>
  );
}
