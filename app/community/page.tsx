import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { PageIntro } from "@/components/Blocks";
import { ProjectGrid } from "@/components/Cards";

export const metadata: Metadata = { title: "Community" };

export default function Community() {
  return (
    <Page>
      <PageIntro eyebrow="Community" title="Teaching, and the people I've worked with.">
        Tutoring, building a curriculum for younger students, and volunteering with the Vedic Sadhana Foundation.
      </PageIntro>
      <ProjectGrid section="community" />
    </Page>
  );
}
