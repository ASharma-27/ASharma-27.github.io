# asharma-27.github.io

Personal research and project portfolio. Next.js (static export) + TypeScript + Tailwind + KaTeX, with
three.js loaded only for the two 3D views. Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every
push to `main`.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000, shows "Material pending" boxes
npm test             # numerical checks behind every computed figure
npm run build        # the live build: pending boxes and unready projects hidden
npm run build:preview  # same, but with pending material shown
```

## Editing content

| What | Where |
|---|---|
| Name, links (Arbor, tutoring, Vedic Sadhana), mentor name, nav | `content/site.ts` |
| Project titles, summaries, dates, status, what's still pending, whether it's live | `content/projects.ts` |
| Photos and videos for galleries | files in `public/images/<project>/`, listed in `content/media.ts` |
| Page text | `app/**/page.tsx` |

A project with `ready: false` only appears in preview builds. Pending boxes (the `<Pending>` component) never
appear on the live site.

### Data files that switch pages from "pending" to real results automatically

| File | Page |
|---|---|
| `public/data/opensim_arm26.json`, `public/models/arm26/meshes.json` (from `tools/opensim/arm26_analysis.py`) | Biomechanics |
| `public/data/buoyancy.csv` (`temperature_C,buoyant_force_N,force_uncertainty_N`) | Buoyancy |
| `public/data/air-quality.csv` (single column `pm25`, hourly) | Air quality |
| `public/data/mri.json` (from `analysis/mri/train.py`) | Brain MRI |

Meridian's application numbers stay hidden until `MERIDIAN_RESULTS_VERIFIED` is set to `true` in
`app/projects/meridian/page.tsx`, after checking them against the real backtest output.

## Provenance labels

Every figure carries one of: **Computed** (generated from code in this repo), **Synthetic data**,
**Illustrative**, **Interactive** or **Pending**. Keep using them for new figures.

## Analyses

- `lib/num/`: TypeScript numerics used by the figures (interpolation, Gaussian processes, covariance
  estimators, reconciliation, physics). Tested in `tests/numerics.test.ts`.
- `analysis/diabetes/`: original v1 script and reproducible v2 re-analysis (Python).
- `analysis/mri/`: original v1 script and v2 training script (not yet run).
- `tools/opensim/`: OpenSim workflow for the biomechanics page (not yet run).

## Pages setting

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.
