import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource/jetbrains-mono/400.css";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/Layout";
import { site } from "@/content/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  icons: { icon: "/favicon.svg" },
  openGraph: { type: "website", siteName: site.name, title: site.title, description: site.description, url: site.url },
  ...(site.googleVerification ? { verification: { google: site.googleVerification } } : {}),
};

/** Structured data telling search engines who the site belongs to and which profiles are theirs. */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url + "/",
  sameAs: [site.links.github, site.links.arbor].filter(Boolean),
  ...(site.links.arbor ? { affiliation: { "@type": "Organization", name: "Arbor Modelling", url: site.links.arbor } } : {}),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:p-3">Skip to content</a>
        <SiteHeader />
        <div id="content">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
