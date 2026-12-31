> **Status update — 2026-12-31:** Historical code-review record; earlier remaining launch gates do not represent today's backlog. See [current status](docs/PROJECT_STATUS.md) and [open items](docs/OPEN_ITEMS.md). No fresh audit was performed for this documentation update.
>
> The original record below is retained unchanged as historical evidence, not current deployment instructions.

# Review remediation — 30 December 2026

The combined review branch incorporates SEO and dormant contact foundations. Nothing in this branch changes the current Worker routing, activates lead collection, creates a domain, enables tracking or authorizes production deployment. No live provider was contacted by tests.

## Finding disposition
| Review item | Change / status |
| --- | --- |
| R01 | Staging-only default build rejects conflicting SEO environment, deletes old dist on entry/failure, verifies HTML noindex, robots, HTTP headers, sharing asset and CSP before exit. Raw Astro build is not a deployment command. |
| R02 | Existing Cloudflare Build command npm run build now runs strict Astro/Worker checks, all tests (isolated SEO artifacts), staging build and final artifact validation. No additional CI platform needed. Verify remote build settings before deploying. |
| R03 | 4 KiB streamed limit plus Content-Length check, five-second overall body read deadline, non-blocking cancellation; regression test with stalled stream. |
| R04 | Unicode name must include a letter; regression tests. |
| R05 | Common JSON API headers, explicit /api and unknown paths, no-store/noindex/nosniff, route tests. |
| R06 | Build-generated CSP hashes for exact inline script/style, restricted origins, anti-framing, base-uri and form-action. No unsafe-inline. Must verify actual browser/headers after staging deployment; adjust narrowly for real Turnstile integration. HSTS pending custom domain. |
| R07 | Staging build locked to approved preview URL; contact handler rejects known Cloudflare preview domains even when configured; production host routing/DNS and preview disabling remain launch gates. No production config is deployed. |
| R08 | Mobile no-JS navigation visible by default; enhanced menu only collapses after handlers wired; link navigation restores meaningful focus. Browser regression testing remains outstanding if executor cannot run browser. |
| R09 | Application-level deadlines for rate limit, verification and mail provider; no auto retry. Acceptance not delivery; client form/status and real inbox test pending activation. Timed-out provider work may continue. |
| R10 | Unchanged intentional placeholders and disabled form. Privacy/accessibility, photo, production content and operational handling remain launch gates. |
| R11 | SEO structured-data public phone/email now reference the same display contact data. Worker destination independently constrained. |
| R12 | No broad CSS cascade refactor without visual regression safety; kept approved design and added only progressive enhancement rules. |
| R13 | Added body timeout, malformed request, route, validation, deadline, artifact and CSP regression checks. Remote HTTP/browser, real Turnstile and real mail integration remain pending. |
| R14 | Online npm audit reported 5 affected dependency entries (2 high, 3 moderate, 0 critical) via Astro -> SVGO -> css-select/css-what/domutils. Latest Astro 7.5.5 still depends on SVGO ^4.1.0 (latest 4.1.0), which uses affected major ranges. npm audit offers a major downgrade to Astro 5.15.9; not applied blindly. Project ships static HTML/assets, not the SVG optimizer, and uses fixed repository assets rather than processing uploaded SVG. Reassess patched compatible releases, review actual exposure before launch; no clean audit claim. Package versions/lock unchanged. |

## Deploy gate
Existing main branch deployment: build command remains `npm run build`, deploy `npx wrangler deploy` only after successful build. This command does not produce indexable HTML. It refuses any `SITE_INDEXABLE` value other than false and any `SITE_URL` other than the existing preview origin. Separate production config and build approval still required.

## Remaining release actions
- Review combined branch, merge only on approval; verify live staging HTTP headers including CSP, robots, 404, OG and responsive keyboard navigation. Check Cloudflare settings for script injection/rewriting that may conflict with CSP.
- Domain registration, HTTPS, canonical host, dedicated production Worker, no alternate indexable preview, Search Console.
- Real mail and Turnstile bindings, frontend form, privacy, retention, trusted mailbox access and accessible state; keep disabled until real delivery proven.
- Confirm desktop/mobile visual checks, accessibility, copy, portrait, and security/advisory review. No analytics or ads.

## Validation results
- Normal staging build passed Astro check, Worker strict TypeScript and 26 automated tests, then generated validated noindex and CSP output.
- Negative deployment check: SITE_INDEXABLE=true npm run build exited 1 and removed stale dist. A subsequent normal staging build succeeded.
- Clean npm ci and staging gate succeeded in an isolated copy; npm warned about install-script approvals for esbuild/workerd, no scripts were manually approved. Online dependency scan completed; see R14. Browser/real Cloudflare responses and provider integration not verified.
