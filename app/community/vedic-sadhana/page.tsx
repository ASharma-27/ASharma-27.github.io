import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { ButtonLink, Figure, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Gallery } from "@/components/Gallery";
import { bySlug } from "@/content/projects";
import { media } from "@/content/media";
import { site, describe } from "@/content/site";

const p = bySlug("vedic-sadhana");
export const metadata: Metadata = { title: "Vedic Sadhana Foundation", description: describe(p.summary) };

const steps = [
  ["Registration", "Families register ahead. Registration numbers set how many devices to prepare and how to staff the welcome desk and demonstrations."],
  ["Check-in", "Arrival is recorded separately from pickup, so a volunteer starting a shift can see who is still waiting."],
  ["Demonstration", "Volunteers show the Sadhana app on a tablet, paired so a first-time volunteer works beside an experienced one."],
  ["Tablet pickup", "Pickup is recorded as its own step, then reconciled against the remaining tablets after the event."],
  ["Setup assistance", "Families who want help finishing setup get it on the spot. The last completed step is recorded."],
  ["Follow-up", "A volunteer can follow up from that recorded step without asking the family to start over. Volunteer feedback shapes the next invitation."],
];

function Workflow() {
  return (
    <ol className="!list-none !pl-0 grid gap-px bg-line border border-line sm:grid-cols-3 rounded-[3px] overflow-hidden">
      {steps.map(([t, d], i) => (
        <li key={t} className="bg-bg p-4 !mt-0">
          <div className="font-mono text-[0.68rem] text-faint">0{i + 1}</div>
          <div className={`mt-1 font-serif text-lg ${i === 1 || i === 3 ? "text-accent" : ""}`}>{t}</div>
          <p className="mt-1 text-sm text-muted leading-relaxed">{d}</p>
        </li>
      ))}
    </ol>
  );
}

export default function Vedic() {
  return (
    <Page>
      <ProjectHeader p={p}>
        <div className="mt-8">
          {site.links.vedicSadhana ? (
            <ButtonLink href={site.links.vedicSadhana}>Visit the Vedic Sadhana Foundation</ButtonLink>
          ) : (
            <Pending title="Add the Foundation's official website (and app store links) in content/site.ts" />
          )}
        </div>
      </ProjectHeader>

      <Section n="01" title="The Foundation">
        <p>
          The Vedic Sadhana Foundation is a nonprofit that helps families learn and pass on Vedic traditions. Its free
          Sadhana app guides people through practice at home, and its community programmes bring people together to
          learn mantra chanting and practice in person.
        </p>
        <p>
          The Foundation&apos;s work is done by its organisers and a team of volunteers. This page describes my part in
          it.
        </p>
      </Section>

      <Section n="02" title="My role">
        <p>
          I have volunteered since Grade 10. I started by welcoming attendees and explaining the programme to
          first-time visitors. Over time my work grew to include:
        </p>
        <ul>
          <li><strong>Outreach.</strong> Writing event invitations with the organisers that explained what each event covered, whether newcomers could take part, and what a tablet demonstration involved.</li>
          <li><strong>Volunteer coordination.</strong> Planning welcome-desk and demonstration coverage from registration estimates, pairing first-time volunteers with experienced ones, and briefing each pair on which questions to answer and which to pass to an organiser.</li>
          <li><strong>Tablet distribution.</strong> Coordinating pickup of tablets for families, as part of the events that introduced the app to hundreds of new users.</li>
          <li><strong>Training others.</strong> By Grade 12, volunteers who had once shadowed me at registration were briefing newer volunteers themselves.</li>
        </ul>
      </Section>

      <Section n="03" title="The event workflow">
        <p>
          Families arrived at different times, and some wanted a demonstration before collecting a tablet. A single
          list couldn&apos;t show who was still waiting. I introduced separate entries for check-in and pickup (highlighted),
          and a record of each family&apos;s last completed setup step.
        </p>
        <Figure provenance="Illustrative" wide caption={<>The distribution workflow as I helped run it. No attendee information is shown or stored here.</>}>
          <Workflow />
        </Figure>
      </Section>

      <Section n="04" title="Photographs">
        {media["vedic-sadhana"].length ? (
          <Gallery id="vedic-sadhana" />
        ) : (
          <Pending title="Approved event photographs" items={["Only photos the Foundation approves", "No identifiable attendees without consent"]} />
        )}
      </Section>
    </Page>
  );
}
