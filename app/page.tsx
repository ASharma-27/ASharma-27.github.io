import Link from "next/link";
import { Page } from "@/components/Layout";
import { Art } from "@/components/Art";
import { ProjectCard, visible } from "@/components/Cards";
import { Eyebrow } from "@/components/Blocks";
import { projects } from "@/content/projects";
import { site } from "@/content/site";

const sections = [
  { href: "/research/", title: "Research", text: "Numerical analysis: interpolation, convergence, and when an approximation can be trusted." },
  { href: "/projects/", title: "Applied modelling", text: "Gaussian processes, classification, regression and computer vision: the method, the code and what it computed." },
  { href: "/arbor/", title: "Arbor", text: "Portfolio risk analytics: testing covariance estimators out of sample for Meridian, Arbor's risk engine." },
  { href: "/physics/", title: "Physics & engineering", text: "Biomechanics, buoyancy and model rocketry." },
  { href: "/community/", title: "Community", text: "Teaching mathematics, building a CAD and coding curriculum, and volunteering with the Vedic Sadhana Foundation." },
];

export default function Home() {
  const featured = projects
    .filter((p) => p.featured && visible(p))
    .sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));
  const [lead, ...rest] = featured;

  return (
    <Page>
      <section className="pt-20 sm:pt-28 pb-16 sm:pb-20 border-b border-line reveal">
        <Eyebrow>{site.name}</Eyebrow>
        <h1 className="mt-5 font-serif text-[2.5rem] sm:text-[4rem] leading-[1.03] tracking-[-0.02em] max-w-[16ch]">
          {site.tagline}
        </h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_auto] items-end">
          <p className="text-lg text-muted leading-relaxed max-w-[58ch]">
            I&apos;m a final-year IB student. Most of what interests me comes down to one question: when can a mathematical
            model be trusted, and how far? This site collects the research, code and experiments that came out of
            chasing it, each written up with its method and its limitations.
          </p>
          <div className="flex gap-5 text-sm">
            <Link href="/about/" className="link">About</Link>
            <a href={site.links.github} className="link" rel="noopener">GitHub ↗</a>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 border-b border-line">
        <div className="flex items-baseline justify-between">
          <Eyebrow>Selected work</Eyebrow>
        </div>
        {lead && (
          <div className="mt-10">
            <Link href={lead.href} className="group grid gap-8 lg:grid-cols-[1.35fr_1fr] items-center">
              <div className="border border-line rounded-[3px] bg-panel/60 overflow-hidden group-hover:border-faint transition-colors">
                <Art kind={lead.art} />
              </div>
              <div>
                <div className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">
                  {lead.kicker} · {lead.dates}
                </div>
                <h2 className="mt-3 font-serif text-[1.8rem] sm:text-[2.2rem] leading-[1.1] tracking-tight group-hover:text-accent transition-colors">
                  {lead.title}
                </h2>
                <p className="mt-4 text-muted leading-relaxed">{lead.summary}</p>
                <span className="mt-5 inline-block text-sm link">Read the research →</span>
              </div>
            </Link>
          </div>
        )}
        <div className="mt-20 grid gap-x-10 gap-y-16 sm:grid-cols-2">
          {rest.map((p) => (
            <ProjectCard key={p.slug} p={p} />
          ))}
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <Eyebrow>Index</Eyebrow>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} className="group grid sm:grid-cols-[260px_1fr_auto] gap-2 sm:gap-8 py-6 items-baseline">
              <span className="font-serif text-xl tracking-tight group-hover:text-accent transition-colors">{s.title}</span>
              <span className="text-muted">{s.text}</span>
              <span className="hidden sm:block text-faint group-hover:text-fg transition-colors">→</span>
            </Link>
          ))}
        </div>
      </section>
    </Page>
  );
}

