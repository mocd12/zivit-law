> **Status update — 2026-12-31:** Historical QA evidence; not a fresh production/device test. Production deploy succeeded and operator confirmed receipt. Open accessibility, desktop/device, dependency and live SEO follow-ups are tracked in [OPEN_ITEMS.md](OPEN_ITEMS.md).
>
> The original record below is retained unchanged as historical evidence, not current deployment instructions.

# Staging QA — 31 December 2026

Scope: static staging artifact, no production release or real submissions. Baseline: staging merge 947ae2a929bad73a512625a6eb40d7cb0d670a9c. Candidate: native mobile menu disclosure and updated documentation.

## Browser and accessibility checks

- Chromium: home at eight viewport widths (320–1440 px); no horizontal overflow, JavaScript errors, or third-party requests during the tested initial loads. Privacy/accessibility at four widths each.
- No-JavaScript home at 320, 390, 720, 721 and 1440 px: navigation remains reachable; initial header and hero positions match JS-enabled rendering.
- Mobile keyboard Enter opens the disclosure; Escape closes it and returns focus to the toggle; activating a navigation anchor closes the menu and focuses its target with JS enabled. Desktop navigation remains available.
- Automated axe: no reported violations in tested pages; home hero and figcaption contrast required manual review. Reviewed contrast ratios 6.15, 14.29, 6.42, 15.45 and estimated worst-case caption compositing ratio 9.82 for the tested color pairs. Not a comprehensive accessibility audit or certification.
- The initial mobile disclosure is closed in HTML and overlays content rather than expanding the header during JS initialization.

## Performance lab

Lighthouse 13.9.1, local Chromium, three runs per device mode; median values, not real-user metrics. Baseline and candidate measured in the same local QA workflow.

| Metric | Baseline mobile | Candidate mobile | Candidate desktop |
|---|---:|---:|---:|
| Performance | 78 | 98 | 100 |
| Accessibility | 100 | 100 | 100 |
| Best practices | 100 | 100 | 100 |
| SEO | 66 | 66 | 66 |
| LCP | 1.243 s | 1.214 s | 0.258 s |
| CLS | 0.186 | 0 | 0 |
| TBT | 527.5 ms | 158 ms | 0 ms |

Candidate mobile performance runs: 98, 87, 99; TBT 158, 531, 130 ms. The variability means the median is not a guaranteed on-device score. CLS was zero in every candidate run. SEO crawlability is intentionally blocked in staging. No change to production indexing or form activation.

## Remaining release validation

Actual devices (including iOS Safari), assistive technology, final production hostname and network, contact delivery with synthetic data in a restricted test, final approved content/images and privacy/accessibility review. No real client records were submitted. No production release or accessibility certification is implied.

## Offline contact integration candidate — 31 December 2026

No site, account, DNS or provider changes required. Node 24, clean locked dependency install. The default staging and production candidate remain static, noindex and form-disabled. The separate local contact artifact uses a reserved synthetic hostname, synthetic key, no real secret, no routes, no remote binding and disabled runtime API. Wrangler 4.177.0 dry-run bundled the actual Worker and recognized ASSETS, EMAIL and CONTACT_RATE_LIMIT; dry-run is not a validation of the real account, sender or delivery.

Manual Chromium browser QA used built HTML/CSP and the real Worker handler via intercepted requests. All 12 scenarios passed:

| Scenario | Width (CSS px) | API calls | Mock email attempts |
|---|---:|---:|---:|
| Accepted | 320, 390, 1440 (3 runs) | 1 each | 1 each |
| Verification rejected | 390 | 1 | 0 |
| Rate limited | 390 | 1 | 0 |
| Mail unconfirmed | 390 | 1 | 1 (failed, no automatic retry) |
| Runtime disabled | 390 | 1 | 0 |
| Expired token | 390 | 0 | 0 |
| Invalid phone | 390 | 0 | 0 |
| Widget script failure | 390 | 0 | 0 |
| JavaScript disabled | 390 | 0 | 0 |
| Rapid double submit | 390 | 1 | 1 |

No horizontal overflow, page errors or unexpected application requests. No live Gmail or Turnstile traffic; the browser script replaces the provider widget and verification response, and the Worker mock email binding never sends. The actual widget iframe, provider behavior, physical devices and full assistive technology evaluation remain open. Reproduce after `npm run verify:contact-candidate` using `scripts/qa-contact-browser.mjs`; see RELEASE_RUNBOOK.md for optional local tooling.

A new audit initially reported 5 high and 3 moderate affected packages. Narrow patch override `miniflare > ws@8.23.4` reduced this to 2 high and 3 moderate (no critical), all in the previously documented Astro/SVGO selector/DOM dependency chain. No major upgrade/downgrade. Repeat before launch and explicitly assess remaining risk; the static artifact and contact Worker do not include these build-time libraries.

## Local release review — 31 December 2026

All 41 automated tests passed, including confirmation that the paid-meeting note is absent and the free initial call remains. Default staging build, static production candidate dry-run, contact candidate dry-run and synthetic release review build/dry-run passed. The release presentation removes preview markers and uses the final canonical URL only in an isolated local artifact. This is not a deployed or approved release, and real provider configuration, email delivery and DNS remain unverified. The final approved-release command was unit-tested, not executed against the real account.

## Live staging integration candidate — 31 December 2026

Local build passed (44 tests, zero Astro errors/warnings) and actual staging config/assets bundled under Wrangler dry-run. The test accepts only one fixed synthetic name/phone, closes automatically at 12:30 Israel time, retains noindex, turns off alternate Worker URLs, and marks test messages. The public staging access exception was requested by the user; no IP allowlist or Zero Trust. Actual provider acceptance and delivery remain to be verified after deployment; no genuine client data was submitted.

### Turnstile initialization fix — 31 December 2026

Live staging showed disabled fields and an unavailable challenge, with a provider warning about calling ready before API initialization; the operator reproduced the disabled fields. Changed to the documented named onload callback and made input editing independent of challenge loading, while submit remains disabled until a token and server-side verification. The no-JS HTML remains disabled. All 45 automated tests and 12 intercepted Chromium scenarios passed, including delayed initialization, script failure with editable inputs and blocked submission, no JS, rejection and duplicate protection. Real Turnstile and Gmail delivery still require live verification.
