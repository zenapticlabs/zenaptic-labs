# zenapticlabs.com — repo contract

The org contract `~/repos/zenapticlabs/AGENTS.md` binds here. This file adds only this repo's facts.

**Production exception:** every merge to `master` auto-deploys to production (https://www.zenapticlabs.com)
through the Vercel Git integration; pull requests get Vercel preview deployments (behind Vercel SSO).
There is no other deploy step, so merging is the deploy — merge only on Sung's explicit instruction.

## Stack

- Astro 5, `output: 'server'`, `@astrojs/vercel` adapter; React 19 islands; Tailwind 4.
- `npm ci` · `npm run dev` · `npm run build` (writes `.vercel/output`).
- `npm run preview` does not work with the Vercel adapter. To test a production build, serve
  `.vercel/output` with a small harness (example: `studio/qa/site-placeholders-2026-11-20/sources/`).
- `master` is protected by the org ruleset "Master Protection": PR with one approving review, no force
  push, no deletion.

## Secrets

Doppler project `zenaptic-labs` (configs `dev`, `stg`, `prd`) holds `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
`SMTP_PASSWORD`, `SMTP_TO_EMAIL`, used by the contact form (`src/lib/email.js`, `src/pages/api/`). The
Vercel project carries the same names for the **production** target only, alongside Doppler's
`DOPPLER_*` markers (Doppler sync), so the contact form cannot send from preview deployments. Values
never enter the repo.

## Homepage structure

- `src/pages/index.astro` composes the reviewed homepage in this order: hero, company strip, evidence
  shelf, before/after record, handoff patterns, project process and privacy position, founder, plans,
  and contact form. Section components live in `src/components/`; shared site chrome is
  `SiteHeader.astro` / `SiteFooter.astro` through `src/layouts/Layout.astro`.
- The homepage evidence shelf always reads `src/data/caseStudies.js`. `src/data/homepage.js` supplies
  only presentation metadata and the four reviewed rooms; it must not duplicate or rewrite project
  captions. The file lists exactly the projects in `studio/gtm/public-portfolio.md` (20 as of
  2026-11-26), the same set as the Upwork agency and freelancer portfolios.
- Card images are `public/assets/case-studies/<slug>.webp`, exported from the covers in
  `studio/gtm/project-covers-2026-11-20/` (Sortle and Waybill from `studio/gtm/upwork-covers-2026-11-19/`),
  the same files uploaded to Upwork. Covers show the product in use, never a landing or login page.
  Personal data is covered with solid bars, never blurred.
- Descriptions, links and metrics come only from `studio/gtm/website-showcase-2026-11-20/manifest.md`;
  only Sung-confirmed metrics appear. The before/after record and role-attributed comments use only
  the reviewed copy in `studio/gtm/website-merged-design-2026-11-26/merged-v3-identity/`.
- The logo strip shows Microsoft, AWS, Bayer, and PFU America as text with the caption "Companies we've done work for"; no channel wording (Sung, 2026-11-26). Prices and plans change only with Sung.
- `/Service` is permanently superseded and returns a 301 redirect to `/`; do not restore a second
  service-detail surface.
- The contact form is the public contact channel. It posts the existing payload to `src/pages/api/route.js`;
  browser tests intercept that request and must never exercise real SMTP.
- Urbanist and IBM Plex Mono are self-hosted under `public/fonts/` with their OFL license files. Do not
  add third-party font requests.

## Verification

`studio/doctrine/qa-gate.md` applies: drive a production build in your own isolated headless browser at
1440×900 and 390×844, light and dark, and capture screenshots. Verify the homepage plus `/privacy` and
`/terms`, the `/Service` 301, the form success/error/loading states without SMTP, the keyboard-closeable
mobile drawer, theme persistence, motion pause/reduced-motion behavior, no 390px horizontal overflow,
and CLS at or below 0.05.
