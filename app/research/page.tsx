import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { PageIntro } from "@/components/Blocks";
import { ProjectGrid } from "@/components/Cards";

export const metadata: Metadata = { title: "Research" };

export default function Research() {
  return (
    <Page>
      <PageIntro eyebrow="Research" title="When can an approximation be trusted?">
        Independent mathematical work, mostly in numerical analysis. Each page states its assumptions, shows computed
        evidence, and says where the argument stops.
      </PageIntro>
      <ProjectGrid section="research" />
    </Page>
  );
}
