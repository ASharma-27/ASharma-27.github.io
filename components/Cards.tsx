import Link from "next/link";
import { Art } from "./Art";
import { StatusTag } from "./Blocks";
import { projects, type Project, type Section } from "@/content/projects";
import { showPending } from "@/content/site";

export const visible = (p: Project) => p.ready || showPending;

export function ProjectCard({ p, large = false }: { p: Project; large?: boolean }) {
  return (
    <Link href={p.href} className="group block">
      <div className="border border-line rounded-[3px] bg-panel/60 overflow-hidden transition-colors group-hover:border-faint">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt="" loading="lazy" className="w-full aspect-[8/5] object-cover block" />
        ) : (
          <Art kind={p.art} />
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">
        <span>{p.kicker}</span>
        <span className="normal-case tracking-normal">{p.dates}</span>
      </div>
      <h3 className={`mt-2 font-serif tracking-tight leading-snug ${large ? "text-[1.5rem]" : "text-[1.2rem]"} group-hover:text-accent transition-colors`}>
        {p.title}
      </h3>
      <p className="mt-2 text-[0.95rem] text-muted leading-relaxed">{p.summary}</p>
      <div className="mt-3 text-xs text-muted">
        <StatusTag p={p} />
        {!p.ready && <span className="ml-2 text-[var(--plot-3)]">· hidden on live site</span>}
      </div>
    </Link>
  );
}

export function ProjectGrid({ section }: { section: Section }) {
  const list = projects.filter((p) => p.section === section && visible(p));
  return (
    <div className="grid gap-x-10 gap-y-16 sm:grid-cols-2 py-14">
      {list.map((p) => (
        <ProjectCard key={p.slug} p={p} />
      ))}
    </div>
  );
}
