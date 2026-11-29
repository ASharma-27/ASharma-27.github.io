import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { PageIntro } from "@/components/Blocks";
import { ProjectGrid } from "@/components/Cards";

export const metadata: Metadata = { title: "Physics & engineering" };

export default function Physics() {
  return (
    <Page>
      <PageIntro eyebrow="Physics & engineering" title="Small experiments, and the principles behind them.">
        A musculoskeletal model of the arm, a buoyancy experiment that led to ocean instruments, a model rocket, and
        short notes on the mathematics inside physical laws.
      </PageIntro>
      <ProjectGrid section="physics" />
    </Page>
  );
}
