/**
 * Site-wide settings. Edit this file to change your name, links and navigation.
 *
 * Links set to null are hidden on the site until you fill them in.
 */

export const site = {
  name: "Amit Sharma",
  shortName: "A. Sharma",
  tagline: "Mathematics, computation, and the systems they describe.",
  /** Used as the home page title in search results. Keep the name first: search engines weigh titles heavily. */
  title: "Amit Sharma – Research & Projects",
  description:
    "Amit Sharma's portfolio: mathematics research, applied modelling, Arbor Modelling's Meridian risk analytics, and physics and engineering projects.",
  /** Google Search Console HTML-tag verification code (the content="..." value). null until set. */
  googleVerification: "sFwOAh457oOPfJIrR9EbSRzoBdVpaA6_39v3ZuJ1DPo" as string | null,
  url: "https://asharma-27.github.io",
  links: {
    github: "https://github.com/ASharma-27",
    // PENDING: fill these in when available.
    arbor: "https://arbormodelling.com/" as string | null,
    tutoring: null as string | null,
    vedicSadhana: null as string | null,
    email: null as string | null, // deliberately left off the public site unless you want it here
  },
  mentor: {
    // CONFIRM spelling: activity lists say "Sarath Kumaar", one essay draft says "Sharath Kumar".
    // Until confirmed is true, the live site says "a Senior AI Specialist" instead of the name.
    name: "Sarath Kumaar",
    title: "Senior AI Specialist",
    confirmed: false,
  },
  nav: [
    { href: "/", label: "Home" },
    { href: "/research/", label: "Research" },
    { href: "/projects/", label: "Applied Modelling" },
    { href: "/arbor/", label: "Arbor" },
    { href: "/physics/", label: "Physics & Engineering" },
    { href: "/community/", label: "Community" },
    { href: "/about/", label: "About" },
  ],
};

/**
 * Pending material (dashed "Material pending" boxes, and pages still waiting on
 * originals) is shown only when NEXT_PUBLIC_SHOW_PENDING=1. `npm run dev` turns
 * it on; the GitHub Pages build leaves it off, so the live site only shows
 * finished content.
 */
export const showPending = process.env.NEXT_PUBLIC_SHOW_PENDING === "1";

/** Page description with the site owner's name attached, so search results tie the page to the name. */
export const describe = (summary: string) => `${summary.replace(/\.?\s*$/, ".")} By ${site.name}.`;

/** The mentor's name if confirmed (or in preview builds), otherwise a description. */
export const mentorLabel = () =>
  site.mentor.confirmed || showPending ? `${site.mentor.name}, a ${site.mentor.title}` : `a ${site.mentor.title}`;
