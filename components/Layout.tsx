import Link from "next/link";
import { site } from "@/content/site";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto max-w-page px-4 sm:px-6 py-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <Link href="/" className="font-serif text-[1.15rem] tracking-tight text-fg">
          {site.name}
        </Link>
        <nav aria-label="Primary" className="-mx-1 flex flex-wrap gap-x-5 gap-y-1 text-[0.86rem] text-muted">
          {site.nav.slice(1).map((n) => (
            <Link key={n.href} href={n.href} className="px-1 hover:text-fg transition-colors">
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-28 border-t border-line">
      <div className="mx-auto max-w-page px-4 sm:px-6 py-10 grid gap-6 sm:grid-cols-[1fr_auto] text-sm text-muted">
        <div>
          <div className="font-serif text-fg text-base">{site.name}</div>
          <p className="mt-1 max-w-md">{site.description}</p>
        </div>
        <div className="flex gap-5 sm:justify-end items-start">
          <a className="link" href={site.links.github} rel="noopener">GitHub</a>
          {site.links.arbor && <a className="link" href={site.links.arbor} rel="noopener">Arbor Modelling</a>}
          {site.links.tutoring && <a className="link" href={site.links.tutoring} rel="noopener">Tutoring</a>}
        </div>
        <p className="text-xs text-faint sm:col-span-2">
          Figures marked <span className="font-mono">Computed</span> are generated from code in this site&apos;s repository.
          Figures marked <span className="font-mono">Illustrative</span> or <span className="font-mono">Synthetic data</span> are
          explanatory and are not experimental results.
        </p>
      </div>
    </footer>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-page px-4 sm:px-6">{children}</main>;
}
