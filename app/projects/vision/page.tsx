import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Note, ProjectHeader, Section } from "@/components/Blocks";
import { bySlug } from "@/content/projects";

const p = bySlug("vision");
export const metadata: Metadata = { title: "Face recognition", description: p.summary };

export default function Vision() {
  return (
    <Page>
      <ProjectHeader p={p} />
      <Section n="01" title="Question">
        <p>
          Two photographs of the same person can differ more, pixel by pixel, than photographs of two different people:
          lighting, angle and expression change everything. So a recogniser can&apos;t compare pixels. It has to compare a
          representation in which images of the same person land close together.
        </p>
        <Note>
          An educational project on public, consented data. It is not, and is not intended to become, a surveillance or
          security product.
        </Note>
      </Section>
    </Page>
  );
}
