/**
 * Central project registry. Every card, listing and project header reads from
 * here. To add a project: add an entry, then create its page under app/.
 *
 * status:
 *   "completed"  – the original work is finished
 *   "ongoing"    – still in progress
 *   "extension"  – a new piece built for this site, labelled as new
 *   "planned"    – not started yet
 *
 * ready: false hides the project from listings on the live site (it still
 * appears in preview builds) until its original material has been added.
 *
 * pending: original material still needed. Shown only in preview builds.
 *
 * Dates use school years. Assumption to confirm: Grade 9 = 2023–24,
 * Grade 10 = 2024–25, Grade 11 = 2025–26, Grade 12 = 2026–27.
 */

export type Status = "completed" | "ongoing" | "extension" | "planned";
export type Section = "research" | "computational" | "physics" | "community";
export type Art = "interp" | "covariance" | "arm" | "gp" | "rocket" | "buoyancy" | "recon" | "orbit" | "classify" | "regression" | "vision" | "curriculum" | "tutoring" | "workflow" | "air";

export type Project = {
  slug: string;
  href: string;
  section: Section;
  title: string;
  kicker: string;
  summary: string;
  dates: string;
  role: string;
  status: Status;
  statusNote?: string;
  art: Art;
  featured?: number;
  ready: boolean;
  pending?: string[];
};

export const projects: Project[] = [
  {
    slug: "interpolation",
    href: "/research/interpolation/",
    section: "research",
    title: "Mean-Square Convergence of Lagrange Interpolation at Legendre Polynomial Zeros",
    kicker: "Numerical analysis",
    summary:
      "Why interpolating a continuous function at the zeros of Legendre polynomials converges in mean square, and why equally spaced points can fail.",
    dates: "Summer 2026 – 2026–27",
    role: "Independent research",
    status: "completed",
    art: "interp",
    featured: 1,
    ready: true,
    pending: ["Exact start date of the summer investigation"],
  },
  {
    slug: "air-quality",
    href: "/research/air-quality/",
    section: "research",
    title: "Sampling, Interpolation and Short Pollution Peaks",
    kicker: "Applied interpolation",
    summary:
      "Reconstructing an hourly air-quality series from sparse samples: which choices catch brief pollution episodes, and which miss them.",
    dates: "2026; reconstructed Nov 2026",
    role: "Independent test during EE research; rebuilt for this site",
    status: "completed",
    statusNote: "later reconstruction",
    art: "air",
    ready: true,
    pending: ["Original hourly data (public/data/air-quality.csv) and its source"],
  },
  {
    slug: "meridian",
    href: "/projects/meridian/",
    section: "computational",
    title: "Arbor Modelling — Meridian",
    kicker: "Portfolio risk analytics",
    summary:
      "How reliable are portfolio risk estimates outside the data they were fitted on? Rolling-window tests of covariance estimators for Meridian, Arbor's risk engine.",
    dates: "Grade 11 – present (2025–)",
    role: "Quantitative modelling contributor in a student-led team",
    status: "ongoing",
    art: "covariance",
    featured: 2,
    ready: true,
    pending: [
      "Arbor Modelling website link and logo",
      "Non-proprietary backtest output that confirms the 25-window / 756 / 21-day test",
      "Names of the two estimators exactly as used in Meridian",
      "How you'd like the wider team credited",
    ],
  },
  {
    slug: "biomechanics",
    href: "/physics/biomechanics/",
    section: "physics",
    title: "Computational Anatomy and the Mechanics of Strength Training",
    kicker: "Biomechanics",
    summary:
      "How shoulder and elbow position change the length of each head of the triceps, studied with a published musculoskeletal model.",
    dates: "Training since Grade 9; modelling 2025–26",
    role: "Independent project",
    status: "ongoing",
    statusNote: "OpenSim results pending",
    art: "arm",
    featured: 3,
    ready: true,
    pending: [
      "Your Blender file (.blend) or renders of the arm model",
      "Arm measurements used to scale it (only if you're happy to publish them)",
      "Any OpenSim screenshots or files you already made",
      "Run tools/opensim/triceps_lengths.py and commit the CSV it writes",
    ],
  },
  {
    slug: "gaussian-processes",
    href: "/projects/gaussian-processes/",
    section: "computational",
    title: "Gaussian Processes and Spatial Prediction",
    kicker: "Bayesian machine learning",
    summary:
      "A probability distribution over maps: how each new observation updates a spatial prediction and shrinks its uncertainty, nearby and nowhere else.",
    dates: "Mentorship 2024–26; this version 2026",
    role: "Mentorship project; interactive version newly built",
    status: "extension",
    art: "gp",
    featured: 4,
    ready: true,
    pending: ["Original mentorship notebook, if it can be shared"],
  },
  {
    slug: "rocketry",
    href: "/physics/rocketry/",
    section: "physics",
    title: "Independent Model Rocketry",
    kicker: "Experimental physics",
    summary:
      "Designing, building and launching a single-stage model rocket, and comparing what the physics predicted with what it did.",
    dates: "Grade 11 (2025–26)",
    role: "Independent project",
    status: "completed",
    art: "rocket",
    featured: 5,
    ready: true,
    pending: [
      "Launch video",
      "Build-stage photos, if any",
      "Exact motor designation and any thrust/drag calculations",
    ],
  },
  {
    slug: "buoyancy",
    href: "/physics/buoyancy/",
    section: "physics",
    title: "Temperature, Density and Buoyant Force",
    kicker: "Experimental physics",
    summary:
      "Measuring the buoyant force on a brass mass as water warms from 5 °C to 90 °C, and why the same effect matters to ocean-profiling floats.",
    dates: "Grade 11 (2025–26)",
    role: "IB Physics Internal Assessment; Argo research afterwards",
    status: "completed",
    art: "buoyancy",
    ready: true,
    pending: ["IA report", "Raw data table (temperature, force, uncertainty)", "Photo of the apparatus"],
  },
  {
    slug: "notes",
    href: "/physics/notes/",
    section: "physics",
    title: "Notes on Mathematical Physics",
    kicker: "Explanatory notes",
    summary: "Short, interactive explanations: Kepler's law of areas, and angular velocity from a whirled stopper to a racket head.",
    dates: "2026",
    role: "Newly written notes",
    status: "extension",
    art: "orbit",
    ready: true,
  },
  {
    slug: "diabetes",
    href: "/projects/diabetes/",
    section: "computational",
    title: "Diabetes Classification",
    kicker: "Applied machine learning",
    summary:
      "An educational comparison of classifiers on clinical measurements, evaluated on patients the models never saw. Not a diagnostic tool.",
    dates: "Grade 10 – 11 (2024–26)",
    role: "Mentorship project; re-analysed for this site",
    status: "completed",
    statusNote: "v2 re-analysis 2026",
    art: "classify",
    ready: true,
  },
  {
    slug: "salary",
    href: "/projects/salary/",
    section: "computational",
    title: "Salary, Education and Experience",
    kicker: "Regression analysis",
    summary:
      "What can a regression say about salaries once experience is held constant, and what can it not say?",
    dates: "Mentorship 2024–26; this version 2026",
    role: "Mentorship question; new analysis written for this site",
    status: "extension",
    art: "regression",
    ready: true,
    pending: ["Original Excel workbook, if you find it"],
  },
  {
    slug: "reconciliation",
    href: "/projects/reconciliation/",
    section: "computational",
    title: "Trade Reconciliation",
    kicker: "Data processing",
    summary:
      "Two ledgers with identical totals can still disagree. Matching records by ID to find duplicates, gaps and quantity breaks, on synthetic data.",
    dates: "Mentorship exercise; demo 2026",
    role: "Mentorship exercise; interactive version newly built",
    status: "extension",
    art: "recon",
    ready: true,
  },
  {
    slug: "mri",
    href: "/projects/mri/",
    section: "computational",
    title: "Brain MRI Tumour Classification",
    kicker: "Computer vision",
    summary:
      "Fine-tuning a pretrained ResNet-50 to classify brain MRI slices, and reviewing the original pipeline for the ways it overstated its own accuracy.",
    dates: "Mentorship project; review 2026",
    role: "Mentorship project; reviewed and rebuilt for this site",
    status: "completed",
    statusNote: "v2 not yet run",
    art: "vision",
    ready: true,
    pending: ["Run analysis/mri/train.py on the dataset and commit public/data/mri.json", "When you built v1 (grade/year)"],
  },
  {
    slug: "vision",
    href: "/projects/vision/",
    section: "computational",
    title: "Face Recognition as a Representation Problem",
    kicker: "Computer vision",
    summary:
      "Two photographs of the same person can differ more than photographs of two people. What should a model compare?",
    dates: "Mentorship 2024–26; this version 2026",
    role: "Mentorship project; new analysis written for this site",
    status: "extension",
    statusNote: "results pending",
    art: "vision",
    ready: true,
    pending: ["Run analysis/vision/eigenfaces.py and commit public/data/vision.json", "Original mentorship code, if you find it"],
  },
  {
    slug: "engineering-club",
    href: "/community/engineering-club/",
    section: "community",
    title: "Engineering Club: Coding and CAD Curriculum",
    kicker: "Teaching",
    summary:
      "A two-part beginner curriculum, one track for coding and one for CAD, taught to younger students and revised from their feedback.",
    dates: "Grade 12 (2026–27)",
    role: "Curriculum designer and workshop lead",
    status: "ongoing",
    art: "curriculum",
    ready: true,
    pending: ["CAD files (STEP/STL) for the gallery", "Workshop slides or handouts", "Photos (with permission)"],
  },
  {
    slug: "tutoring",
    href: "/community/tutoring/",
    section: "community",
    title: "Independent Mathematics Tutoring",
    kicker: "Teaching",
    summary:
      "One-to-one lessons for Grade 9–10 students in functions and polynomials, planned around each student's specific gaps.",
    dates: "Grade 10 – 11 (2024–26)",
    role: "Founder and tutor",
    status: "completed",
    art: "tutoring",
    ready: true,
    pending: ["Tutoring website link", "Any original worksheets you used"],
  },
  {
    slug: "vedic-sadhana",
    href: "/community/vedic-sadhana/",
    section: "community",
    title: "Vedic Sadhana Foundation",
    kicker: "Community service",
    summary:
      "Volunteering with a nonprofit that helps families learn and pass on Vedic practice: outreach, volunteer training and tablet distribution.",
    dates: "Grade 10 – present (2024–)",
    role: "Volunteer: outreach, volunteer coordination, event logistics",
    status: "ongoing",
    art: "workflow",
    ready: true,
    pending: [
      "Official Foundation website and app links",
      "Approved photographs (no attendee faces without consent)",
      "Confirmation of how the Foundation would like to be described",
    ],
  },
];

export const bySlug = (slug: string) => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project ${slug}`);
  return p;
};

export const statusLabel: Record<Status, string> = {
  completed: "Completed",
  ongoing: "Ongoing",
  extension: "New extension",
  planned: "Planned",
};
