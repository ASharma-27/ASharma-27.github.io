import Link from "next/link";
import { showPending } from "@/content/site";
import { statusLabel, type Project } from "@/content/projects";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-faint">{children}</div>;
}

export function StatusTag({ p }: { p: Project }) {
  const dot = p.status === "ongoing" ? "bg-accent" : p.status === "extension" ? "bg-[var(--plot-3)]" : "bg-fg";
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {statusLabel[p.status]}
      {p.statusNote && <span className="text-faint">· {p.statusNote}</span>}
    </span>
  );
}

/** Title block used at the top of every project page. */
export function ProjectHeader({ p, children }: { p: Project; children?: React.ReactNode }) {
  return (
    <div className="pt-14 sm:pt-20 pb-10 border-b border-line reveal">
      <Eyebrow>{p.kicker}</Eyebrow>
      <h1 className="mt-4 font-serif text-[2.1rem] sm:text-[2.9rem] leading-[1.08] tracking-tight max-w-[22ch] text-balance">
        {p.title}
      </h1>
      <p className="mt-5 text-lg text-muted max-w-[60ch] leading-relaxed">{p.summary}</p>
      <dl className="mt-9 grid grid-cols-1 sm:grid-cols-3 gap-y-4 gap-x-8 text-sm border-t border-line pt-5">
        <div>
          <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Date</dt>
          <dd className="mt-1">{p.dates}</dd>
        </div>
        <div>
          <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Role</dt>
          <dd className="mt-1">{p.role}</dd>
        </div>
        <div>
          <dt className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Status</dt>
          <dd className="mt-1"><StatusTag p={p} /></dd>
        </div>
      </dl>
      {children}
      {showPending && p.pending && p.pending.length > 0 && (
        <Pending title="Original material still needed for this page" items={p.pending} />
      )}
    </div>
  );
}

/** Numbered section with a sticky label column on wide screens. */
export function Section({ n, title, children, id }: { n?: string; title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="py-12 sm:py-14 border-b border-line grid lg:grid-cols-[200px_1fr] gap-x-12 gap-y-5">
      <div className="lg:sticky lg:top-8 self-start">
        {n && <div className="font-mono text-[0.72rem] text-faint">{n}</div>}
        <h2 className="mt-1 font-serif text-[1.45rem] leading-snug tracking-tight">{title}</h2>
      </div>
      <div className="prose-body min-w-0">{children}</div>
    </section>
  );
}

export type Provenance = "Computed" | "Illustrative" | "Synthetic data" | "Interactive" | "Pending";

export function Figure({
  children,
  caption,
  provenance,
  wide = false,
}: {
  children: React.ReactNode;
  caption: React.ReactNode;
  provenance: Provenance;
  wide?: boolean;
}) {
  return (
    <figure className={`my-9 ${wide ? "" : "max-w-[760px]"}`}>
      <div className="rounded-[3px] border border-line bg-bg p-3 sm:p-5">{children}</div>
      <figcaption className="mt-3 text-[0.84rem] leading-relaxed text-muted max-w-[68ch]">
        <span className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-fg mr-2 border border-line px-1.5 py-[1px] rounded-[2px]">
          {provenance}
        </span>
        {caption}
      </figcaption>
    </figure>
  );
}

/** Dashed box listing material still to come. Rendered only in preview builds. */
export function Pending({ title, items, children }: { title: string; items?: string[]; children?: React.ReactNode }) {
  if (!showPending) return null;
  return (
    <aside className="my-8 rounded-[3px] border border-dashed border-[var(--plot-3)] p-4 text-sm max-w-[760px]">
      <div className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[var(--plot-3)]">Material pending · preview only</div>
      <div className="mt-1 font-medium">{title}</div>
      {items && (
        <ul className="mt-2 space-y-1 text-muted">
          {items.map((i) => (
            <li key={i}>— {i}</li>
          ))}
        </ul>
      )}
      {children && <div className="mt-2 text-muted">{children}</div>}
    </aside>
  );
}

export function Note({ children, label = "Note" }: { children: React.ReactNode; label?: string }) {
  return (
    <aside className="my-7 border-l-2 border-accent pl-4 text-[0.95rem] text-muted max-w-[68ch]">
      <span className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-fg mr-2">{label}</span>
      {children}
    </aside>
  );
}

export function References({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="!list-none !pl-0 space-y-3 text-[0.92rem] text-muted">
      {items.map((r, i) => (
        <li key={i} className="grid grid-cols-[2.2rem_1fr]">
          <span className="font-mono text-faint">[{i + 1}]</span>
          <span>{r}</span>
        </li>
      ))}
    </ol>
  );
}

export function ButtonLink({ href, children, external = true }: { href: string; children: React.ReactNode; external?: boolean }) {
  const cls =
    "inline-flex items-center gap-2 rounded-[3px] bg-fg text-bg px-4 py-2.5 text-sm font-medium hover:opacity-85 transition-opacity";
  return external ? (
    <a href={href} className={cls} rel="noopener">
      {children} <span aria-hidden>↗</span>
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children} <span aria-hidden>→</span>
    </Link>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="pt-14 sm:pt-20 pb-10 border-b border-line reveal">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-4 font-serif text-[2.2rem] sm:text-[3rem] leading-[1.06] tracking-tight max-w-[20ch]">{title}</h1>
      {children && <div className="mt-5 text-lg text-muted max-w-[62ch] leading-relaxed">{children}</div>}
    </div>
  );
}
