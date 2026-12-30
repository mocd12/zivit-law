# Zivit Law — two environments

Decision approved 31 December 2026. This document describes the target architecture, not a completed Cloudflare migration or a launch approval.

| Property | Staging | Production |
| --- | --- | --- |
| Worker | zivit-law (existing) | zivit-law-production (not provisioned) |
| Git branch after migration | staging | main |
| Hostname | zivit-law.zivit-law.workers.dev | zivitlaw.co.il (canonical, after approval) |
| Access | named authorized users through Cloudflare Access (planned) | public only after release approval |
| Indexing | always noindex | indexable only in approved release |
| Contact | disabled now; fictional data only during protected testing | verified real delivery only after approval |
| Runtime secrets/bindings | separate, when introduced | separate, when introduced |
| Deployment | Cloudflare Git builds on staging merges, containing local quality gates | explicit manual approved release from a verified main commit initially |

There is no persistent third environment. A production candidate is a non-indexable **build artifact**, not a Worker deployment or an extra hostname.

## Migration without changing the current site

Current Cloudflare Git integration still points at main. Until its branch setting is changed and verified, no merge to main is permitted.

1. Completed: staging was created at main SHA 0717617c0509e24852039387298330b7fd622cb1 and verified identical. Draft PR #1 was retargeted to staging; the historical preproduction-dev branch is only a development branch, not a third environment. Existing preview builds were disabled by the operator; do not re-enable them. No merge or main change.
2. In Cloudflare Workers & Pages → zivit-law → Settings → Builds → Production, change **Production branch** from main to staging. This is Cloudflare's label for the deployed branch of that Worker; the Worker remains our staging environment. Keep root "/", build "npm run build", deploy "npx wrangler deploy", the existing scoped build token, and no additional build variables/secrets. Leave preview branch builds disabled. If switching triggers a deployment, it is the same starting commit. Verify its build, URL, noindex and disabled form before any new merge.
3. Require passing PR validation and protect main and staging from direct pushes where supported. Use PRs from feature branches to staging, then a release PR from staging to main. The CI job rejects other sources for a main PR; it does not itself prevent someone from merging or pushing unless branch rules require it. If branch protections cannot be configured, enforce the release gate manually. Do not merge the draft until CI passes and the operator approves the transition.
4. Configure Cloudflare Access only on zivit-law, allowing explicitly approved email addresses; use All traffic for this Worker, not Protect all Workers. Verify logged-out requests are denied/challenged and authorized users can reach the site. Before contact testing, verify every reachable staging hostname is covered. Noindex is not access control.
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

## Before launch

1. Confirm domain activation, TLS and DNS, then choose redirect from www to the canonical apex. Do not attach the apex or enable public production serving until authorized.
2. In protected staging, prepare and test the actual contact Worker, runtime secrets, isolated Turnstile and rate-limit configuration, authenticated email sender, fixed verified recipient, and delivery using fictional data. Never log inquiry content or transmit it to analytics. No production contact secrets in staging, and no secrets/customer data in the public repository.
3. Final content, approved portrait, privacy/accessibility, desktop/mobile and dependency review must be completed. Prepare a separately reviewed release configuration and gated production build for the real origin; confirm noindex on staging/error pages, canonical and sitemap, redirects and application security.
4. After explicit release approval, merge verified staging commit via PR to main, revalidate the exact main commit and its release artifact, record deployment version and rollback target, and deploy manually to zivit-law-production. Verify TLS, URLs, form delivery, headers, and indexing externally. On failure roll back the Worker version or disable contact, and verify restored service. No third Worker is needed.
5. Marketing and analytics remain deferred until after site launch.

Follow [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) for acceptance gates.
