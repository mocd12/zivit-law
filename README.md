# Zivit Law — A3 staging website

Static Astro one-pager in Hebrew (RTL), based on the selected Option A2 design.
The site is a **publicly reachable staging preview**, not an approved launch.
A3 contains the reviewed copy, corrected LL.B. credentials, a single hero
WhatsApp CTA, and the business phone, WhatsApp and email links. The hero and about images use responsive WebP derivatives of the two supplied portrait candidates. The depicted workplace is marked illustrative; final visual and publication approval remains pending. The disabled contact
mockup cannot collect or transmit any data. Final launch review is still pending.
A2 reference commit: 5bbbcedbc2a9741226d0c61ed9528f0cb45ac43b.

## Local development (Node 24)
- `npm ci`
- `npm run dev`
- `npm run check`
- `npm test` — isolated local builds and mock API tests
- `npm run build` — staging-only gate: clean artifact, Astro/Worker type checks, tests, staging build and output verification
- `npm run verify:production-candidate` — validates an isolated non-indexable artifact and Wrangler dry-run; no deploy
- `npm run preview`
- `npm run cf:dev` (after building)

Copy lives in `src/content/site.ts`; the page and reusable components live in
`src/pages`, `src/components`, and `src/layouts`. Styles and static assets are
separate. No analytics or custom fonts. Staging now uses the Turnstile-protected contact Worker for a short, synthetic-only email integration test.

## Cloudflare Workers Builds — deployed staging

| Setting | Value |
|---|---|
| Worker name | zivit-law |
| Production branch (Cloudflare label) | staging |
| Root directory | repository root |
| Node build variable | NODE_VERSION=24 |
| Build command | npm run build |
| Deploy command | npx wrangler deploy |

Wrangler serves `dist-contact/` at `staging.zivitlaw.co.il` only, after the static baseline and integration build gates pass. The former `dist/` remains a local static baseline. The default build cannot produce an indexable artifact. Do not bypass the configured build command. The existing GitHub integration
deploys when staging changes. The repository is public; never commit secrets,
customer records or personal documents.

The default build remains non-indexable (HTML and HTTP noindex); robots.txt allows crawling so crawlers can see noindex. This is **not access control**. See [REVIEW_FIXES.md](REVIEW_FIXES.md) for validation and remaining launch gates, and [SEO_SETUP.md](SEO_SETUP.md) for the separate, explicit production build and launch checks. Before launch: approve all text and assets, configure secure server-side form delivery, complete privacy/accessibility
review, connect a custom domain, and test all features on desktop and mobile.

## Approved two-environment model
- [Deployment architecture and migration](docs/DEPLOYMENT_ARCHITECTURE.md) — staging branch → public noindex staging Worker (temporary synthetic-only contact test); main → production Worker after manual release approval. The production candidate is a local/CI build artifact, not a third environment.
- Staging branch selection has been verified by successive live updates. Do not merge to main until release approval. No production deployment workflow is enabled. User approved omitting Access/IP restrictions for this temporary synthetic-only contact test. The Worker rejects all other leads and closes automatically at 2026-12-31T10:30:00Z; no real production leads.

## Launch preparation
- [Launch checklist](docs/LAUNCH_CHECKLIST.md) — pre-domain, custom-domain integration, and launch gates.
- [Final content review](docs/FINAL_CONTENT_REVIEW.md) and [maintenance/rollback](docs/MAINTENANCE.md).
- [Release runbook](docs/RELEASE_RUNBOOK.md) — batch configuration and validation steps; `npm run verify:contact-candidate` dry-runs the active form and API with synthetic-only configuration, no deployment. `npm run verify:release-review` verifies the proposed launch presentation and SEO locally. The approval-gated `npm run build:approved-release` generates a local artifact/config and dry-runs only; no live deployment or auto-production trigger.
- [Privacy/accessibility drafts](docs/PRIVACY_ACCESSIBILITY_DRAFT.md) — draft pages are served at /privacy and /accessibility in staging only; not an accessibility certification.
- The staging build also runs targeted static quality and raw asset size checks. Lab browser results are recorded in docs/QA_RESULTS.md; real-device and assistive-technology testing remain separate manual gates.
