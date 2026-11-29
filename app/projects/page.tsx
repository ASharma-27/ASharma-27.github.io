import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Layout";
import { PageIntro } from "@/components/Blocks";
import { ProjectGrid } from "@/components/Cards";

export const metadata: Metadata = { title: "Applied modelling" };

export default function Projects() {
  return (
    <Page>
      <PageIntro eyebrow="Applied modelling" title="Models, and how to check them.">
        Statistical modelling, machine learning and data work. Most of it began in a weekly{" "}
        <Link href="/mentorship/" className="link">mentorship</Link>. Each project goes from the mathematical method to the code that
        implements it to what it computed.
      </PageIntro>
      <ProjectGrid section="computational" />
    </Page>
  );
}
