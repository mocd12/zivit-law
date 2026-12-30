# Production candidate — inactive preparation

Domain: zivitlaw.co.il (apex, proposed canonical; www will redirect to it).
Current public site: unchanged staging Worker. The candidate is not a launch.

| Property | Staging | Production candidate |
| --- | --- | --- |
| Worker | zivit-law | zivit-law-production |
| Config | wrangler.jsonc | wrangler.preproduction.jsonc |
| Build | npm run build | npm run build:preproduction |
| Output | dist | dist-preproduction |
| Indexing | noindex | noindex |
| Contact | disabled | disabled |
| Public route | existing workers.dev | none configured |
| Runtime/API/email/Turnstile bindings | none | none |

## Local checks (no Cloudflare credentials required)

Use Node 24 and the repository lockfile: `npm ci`, then `npm run build:preproduction`. The script rejects a different origin, attempts to opt into indexing, form activation, or Turnstile credentials. It clears stale candidate output, runs type and regression tests serially, invokes Astro with an explicit separate output directory, and validates actual HTML, CSP hashes, noindex, absence of a sitemap and contact widget, OG URL/image, local assets, and quality budgets. The isolated output is also the default for raw non-indexable builds with a custom origin, so an omitted CLI override does not write to dist. The guarded staging build, candidate build, and npm test use the same fail-closed .astro-build.lock to prevent collisions over Astro's shared intermediate files. Do not run raw Astro or dev concurrently with these commands; after interruption, verify no build is still running before manually removing a stale lock. The candidate asset inventory is explicitly allowlisted; new pages/assets require deliberate review. The gate rejects extra or conflicting header rules, including header detachment. It does not touch dist. `npm run verify:preproduction` additionally invokes Wrangler with **--dry-run**, not upload. No live deployment command is provided. The config validator rejects any unapproved key, route, runtime binding, preview, build hook, or environment overlay.

The CI workflow runs on pull requests targeting main and manual dispatch once available; it has read-only repository permissions and no deployment step or Cloudflare credential. Cloudflare's existing Git integration remains separate; disable Enable Preview Builds on the existing staging Worker (Settings > Build(s) > Branch control; legacy UI wording can differ) and confirm the production branch is main before pushing a branch, and do not merge until authorized. The workflow itself has not yet run on GitHub.

Noindex is not access control. The candidate does not have a public URL because workers.dev and previews are disabled and no custom route is declared. Once an actual hostname is bound, use access restriction for confidential pre-launch tests. Do not attach the apex yet.

## Planned next stages (not implemented or enabled)

1. Confirm domain activation, TLS and DNS. Keep staging unchanged. Decide whether to add Cloudflare Access for a controlled candidate hostname before binding/serving it. Do not connect www separately until a tested redirect is in place.
2. Confirm final content approval, portrait, privacy and accessibility. Prepare separate non-indexable contact build (dist-contact), corresponding Worker configuration and allowed hostname. Verify the domain-specific Turnstile key and provider configuration, and supply Secret only through Cloudflare Secrets. Do not add account data or secrets to the public repository.
3. Verify mail sender domain and authenticated DNS; restrict recipient and sender bindings. Enable only under access restrictions with fictional test data and verify actual receipt. Never include inquiry content in logs or analytics.
4. Implement and test canonical, 301/308 redirect from www to apex (preserve safe path/query), HTTP-to-HTTPS, sitemap, OG, noindex on 404, then replace candidate config with a reviewed release config. Recheck accessibility, performance, dependency audit and security headers. The canonical and sitemap remain intentionally absent in this candidate; existing synthetic release tests check the SEO mechanism.
5. Release only after explicit approval. Record immutable deployment version and rollback plan; ensure staging retains noindex and disabled contact.

This is a local technical preparation step only. No new public endpoint, DNS record, token, mail binding, paid subscription or deployment is created.
