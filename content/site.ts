/**
 * Site-wide settings. Edit this file to change your name, links and navigation.
 *
 * Links set to null are hidden on the site until you fill them in.
 */

export const site = {
  // CONFIRM: the name you want shown publicly.
  name: "Rajan Sharma",
  shortName: "R. Sharma",
  tagline: "Mathematics, computation, and the systems they describe.",
  description:
    "Research notes, computational projects and experiments in mathematics, modelling, physics and engineering.",
  url: "https://asharma-27.github.io",
  links: {
    github: "https://github.com/ASharma-27",
    // PENDING: fill these in when available.
    arbor: null as string | null,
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
    { href: "/projects/", label: "Computational" },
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

/** The mentor's name if confirmed (or in preview builds), otherwise a description. */
export const mentorLabel = () =>
  site.mentor.confirmed || showPending ? `${site.mentor.name}, a ${site.mentor.title}` : `a ${site.mentor.title}`;
