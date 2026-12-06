import { describe } from "@/content/site";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { ButtonLink, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Gallery } from "@/components/Gallery";
import { bySlug } from "@/content/projects";
import { media } from "@/content/media";

const p = bySlug("engineering-club");
export const metadata: Metadata = { title: "Engineering Club", description: describe(p.summary) };

/**
 * Fill in the real sessions from your workshop materials. Leave arrays empty
 * until then. Mark anything newly made for the site with isNew: true.
 */
const tracks: { name: string; audience: string; sessions: { title: string; summary: string; isNew?: boolean }[] }[] = [
  { name: "Part 1 · Coding", audience: "For students new to programming, with extension tasks for those who could already code.", sessions: [] },
  { name: "Part 2 · CAD", audience: "For students more comfortable designing parts, starting from sketches and building to assemblies.", sessions: [] },
];

export default function EngineeringClub() {
  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="What I did">
        <p>
          In my final year I joined my school&apos;s Engineering Club, designed coding and CAD projects with other members,
          and built a two-part beginner curriculum for younger students.
        </p>
        <p>
          The students came in at different levels. Some could already code; others were more comfortable designing
          parts in CAD. So I taught both workshops, adapted the exercises to each student&apos;s experience, and revised
          the lessons using their feedback.
        </p>
      </Section>

      <Section n="02" title="Curriculum">
        <div className="grid gap-6 sm:grid-cols-2 not-prose">
          {tracks.map((t) => (
            <div key={t.name} className="rounded-[3px] border border-line p-5">
              <div className="font-serif text-xl">{t.name}</div>
              <p className="mt-2 text-sm text-muted">{t.audience}</p>
              {t.sessions.length > 0 && (
                <ol className="mt-4 space-y-3 text-sm">
                  {t.sessions.map((s, i) => (
                    <li key={s.title} className="grid grid-cols-[1.8rem_1fr]">
                      <span className="font-mono text-faint">{i + 1}</span>
                      <span>
                        <strong>{s.title}</strong>
                        {s.isNew && <span className="ml-2 font-mono text-[0.65rem] uppercase text-[var(--plot-3)]">new</span>}
                        <br />
                        <span className="text-muted">{s.summary}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
        <Pending title="Session list for each part" items={["Fill in the tracks array in app/community/engineering-club/page.tsx from your slides or handouts", "Example exercises at two difficulty levels"]} />
      </Section>

      <Section n="03" title="Teaching slides">
        <p>
          This is the deck I teach the club from: 24 slides across five weekly sessions. Part 1 covers Python, from
          variables to functions, and ends with a gear ratio calculator. Part 2 moves to 3D design in Onshape or Fusion
          360, from a first sketch to an exported phone stand ready to print. Students work in pairs, one who has coded
          before and one who has used CAD, and every lesson has a &ldquo;Try it&rdquo; task with a bonus for those who
          finish early.
        </p>
        <figure className="my-9 not-prose">
          <a href="/papers/engineering-club-code-cad-teaching-deck.pdf" rel="noopener" className="block rounded-[3px] border border-line bg-bg p-3 sm:p-5 hover:opacity-90 transition-opacity">
            <img
              src="/images/engineering-club/teaching-deck-preview.jpg"
              alt="All 24 slides of the Code + CAD course: Python lessons on variables, input, decisions, loops and functions, a gear ratio project, then CAD lessons on sketching, extruding, fillets and holes, a keychain tag, exporting STL files and a phone stand"
              className="w-full h-auto rounded-[3px]"
              loading="lazy"
            />
          </a>
          <figcaption className="mt-3 text-[0.84rem] leading-relaxed text-muted max-w-[68ch]">
            Code + CAD: a starter course. Engineering Club, 2026. Click the slides to open the full deck.
          </figcaption>
        </figure>
        <div className="not-prose">
          <ButtonLink href="/papers/engineering-club-code-cad-teaching-deck.pdf">Open the teaching deck (PDF, 24 slides)</ButtonLink>
        </div>
        {media["engineering-club"].length > 0 && <Gallery id="engineering-club" />}
      </Section>
    </Page>
  );
}
