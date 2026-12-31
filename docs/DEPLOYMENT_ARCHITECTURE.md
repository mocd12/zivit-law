# Zivit Law — two environments

Decision approved 31 December 2026. Staging migration completed and verified; production remains planned and not authorized.

| Property | Staging | Production |
| --- | --- | --- |
| Worker | zivit-law (existing) | zivit-law-production (not provisioned) |
| Git branch | staging | main |
| Hostname | zivit-law.zivit-law.workers.dev | zivitlaw.co.il (canonical, after approval) |
| Access | public noindex; short synthetic-only contact test with cutoff, no IP restriction approved by user | public only after release approval |
| Indexing | always noindex | indexable only in approved release |
| Contact | disabled now; fictional data only during protected testing | verified real delivery only after approval |
| Runtime secrets/bindings | separate, when introduced | separate, when introduced |
| Deployment | Cloudflare Git builds on staging merges, containing local quality gates | explicit manual approved release from a verified main commit initially |

There is no persistent third environment. A production candidate is a non-indexable **build artifact**, not a Worker deployment or an extra hostname.

## Migration without changing the current site

Cloudflare Git integration was switched to staging and verified through live PR #1–#3 deployments. Main remains unchanged and reserved for an approved release.

1. Completed: staging was created from main. PR #1–#3 merged into staging only; existing preview builds are disabled. The historical preproduction-dev branch is only a development branch, not a third environment.
2. Completed: in Cloudflare Workers & Pages → zivit-law → Settings → Builds → Production, the **Production branch** was changed from main to staging. This is Cloudflare's label for the deployed branch of that Worker; the Worker remains our staging environment. Keep root "/", build "npm run build", deploy "npx wrangler deploy", the existing scoped build token, and no additional build variables/secrets. Leave preview branch builds disabled. Live staging deployment and disabled form were verified.
3. Branch rules for main and staging were configured by the operator; verify passing required CI before every merge. Use PRs from feature branches to staging, then a release PR from staging to main. The CI job rejects other sources for a main PR; it does not itself prevent someone from merging or pushing unless branch rules require it. If branch protections cannot be configured, enforce the release gate manually. Batch reviewed changes into a single ready PR where feasible, avoiding duplicate CI runs from draft transitions.
4. Cloudflare Access setup is deferred while staging is static and the form is disabled. Before any real mail integration, decide on a controlled test method (Access or an equivalent reviewed restriction), use fictional data, and verify unauthenticated requests cannot submit test leads. Noindex is not access control. Never protect production or all account Workers for this staging-only purpose.
5. Keep production deployment manual and separate from staging. Do not connect a production build trigger to main until a dedicated, reviewed production release configuration exists and release authorization is implemented. Never point staging's default config at the production artifact.

## Local and CI: production candidate (no deployment)

| Property | Staging build | Production candidate build |
| --- | --- | --- |
| Command | npm run build | npm run verify:production-candidate |
| Config | wrangler.jsonc | wrangler.production-candidate.jsonc |
| Output | dist | dist-production-candidate |
| Indexing and contact | disabled | disabled |
| URLs | existing staging only after its own deploy | none; dry-run only |
| Runtime/API/email/Turnstile bindings | none in current config | none |

Use Node 24 and the checked-in lockfile: `npm ci`. The candidate script rejects attempts to use a different origin, enable indexing/contact, or supply Turnstile credentials. It clears stale candidate output, runs type and regression tests serially, builds Astro to a separate directory, verifies actual HTML, CSP hashes, noindex, absence of sitemap and active contact, OG URL/image, local assets and quality budgets. The output selection prevents a raw non-indexable build with a custom origin from overwriting staging. Both guarded builds and npm test share .astro-build.lock because Astro shares intermediate files. Do not run raw Astro or dev concurrently; after interruption verify no build is running before manually removing a stale lock. The candidate asset inventory and configuration are explicitly allowlisted; changes require review, including new pages/assets, routes, bindings and headers.

`npm run build:production-candidate` performs the same local gate without Wrangler; `npm run verify:production-candidate` additionally runs Wrangler **--dry-run**, not upload. The candidate config names the planned production Worker, but routes, workers.dev and preview_urls are disabled. Do not run live deploy using this config. The raw indexable build remains a synthetic SEO test, not an approved release command. Old dist-preproduction output is ignored for safety and is no longer generated.

GitHub Actions validates PRs to staging and main using read-only repository permissions, pinned actions, no Cloudflare credentials and no deployment step. Local tests are not proof that GitHub CI ran; confirm the job conclusion on the PR. Branch preview automation is intentionally off. Cloudflare staging deployment runs the same gated npm build, but a direct push would bypass PR review; enforce branch rules and the PR process separately.

A third *local artifact*, not another environment, is generated by `npm run verify:contact-candidate` under ignored `.wrangler/contact-candidate/`. It checks active-form HTML and CSP, builds the actual API Worker with synthetic-only bindings, no routes and disabled runtime form, and dry-runs Wrangler. It never deploys or sends mail. Runbook: [RELEASE_RUNBOOK.md](RELEASE_RUNBOOK.md).

## Before launch

1. Confirm domain activation, TLS and DNS, then choose redirect from www to the canonical apex. Do not attach the apex or enable public production serving until authorized.
2. In protected staging, prepare and test the actual contact Worker, runtime secrets, isolated Turnstile and rate-limit configuration, authenticated email sender, fixed verified recipient, and delivery using fictional data. Never log inquiry content or transmit it to analytics. No production contact secrets in staging, and no secrets/customer data in the public repository.
3. Final content, approved portrait, privacy/accessibility, desktop/mobile and dependency review must be completed. Prepare a separately reviewed release configuration and gated production build for the real origin; confirm noindex on staging/error pages, canonical and sitemap, redirects and application security.
4. After explicit release approval, merge verified staging commit via PR to main, revalidate the exact main commit and its release artifact, record deployment version and rollback target, and deploy manually to zivit-law-production. Verify TLS, URLs, form delivery, headers, and indexing externally. On failure roll back the Worker version or disable contact, and verify restored service. No third Worker is needed.
5. Marketing and analytics remain deferred until after site launch.

Follow [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) for acceptance gates.

**31 December update:** Staging custom hostname and public synthetic-only integration test replace the previous workers.dev-only static deployment. See RELEASE_RUNBOOK.md for exact scope and cutoff. Production remains unchanged.
