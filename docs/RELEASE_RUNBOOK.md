# Zivit Law — remaining release sequence

31 December 2026. Preparation only. No DNS, account settings, real delivery, indexing or production deployment is authorized by this document. Keep the existing public staging Worker static until the protected integration test is ready.

## Live staging integration decision — 31 December 2026

Supersedes the protected-host requirement in Batch 1/2 for this short test only, at the user's request. Domain activation and staging custom domain verified; Email Sending onboarding and staging Turnstile hostname addition reported by operator. No IP rule or Zero Trust is required. The live staging Worker config uses only staging.zivitlaw.co.il, disables workers.dev and previews, retains noindex/CSP, restricts sender/recipient, uses separate rate-limit namespace, and accepts **only** the fixed synthetic pair in src/config/staging-test.ts. The mail subject starts [בדיקה]. Runtime still fails closed if secret/bindings are unavailable; the cutoff is 2026-12-31T10:30:00Z (12:30 Israel). After that no staging email can be sent even on redeploy; if necessary, explicitly extend the test after review. Do not submit client details. User must verify actual receipt in Gmail; accepted API response does not establish delivery. Disable contact or let the cutoff take effect after test, and restore disabled presentation in next planned update. No production changes.

Existing Cloudflare build/deploy commands stay npm run build / npx wrangler deploy. The build additionally checks and creates dist-contact from the exact staging config; the static baseline and production candidate remain isolated. CI never uploads. Deployment may require confirmation of DNS route, binding permissions, or missing real secret in the dashboard; never paste the secret in Git or chat.

## Already possible without DNS

- `npm ci`, `npm run build`, `npm run verify:production-candidate` and `npm run verify:contact-candidate` with Node 24. The last command builds synthetic active-form assets under `.wrangler/contact-candidate/assets` and performs **only** a Wrangler dry-run. It generates an unrouted, disabled test configuration using a reserved .example origin, dummy recipient and no secret or remote binding. Never deploy that configuration.
- CI validates these gates plus `npm run verify:release-review` and never deploys. The manual browser test in `scripts/qa-contact-browser.mjs` exercises the built assets, real application Worker router and actual form script with intercepted/mock Turnstile, rate limiter and email. All application requests are intercepted; no real provider requests or email delivery. Install the optional browser test tooling outside the repository (e.g. in a temporary directory: `npm install playwright-core@1.66.1 @sparticuz/chromium@158.0.1`), then from this repo run `CONTACT_QA_PACKAGE_ROOT=/absolute/path/to/tool-directory node scripts/qa-contact-browser.mjs` on a compatible Linux environment. This is not another persistent environment.
- Actual iOS/Android, desktop approval and assistive technology, final photos and legal content/policy approval do not depend on domain activation. Review them against the existing staging URL. Do not mark automated tests as full accessibility certification.
- Dependency review: the 31 December audit initially reported 5 high and 3 moderate affected packages. A narrow patch override to ws 8.23.4 under miniflare removed the new WebSocket advisory chain; the follow-up audit reports 2 high and 3 moderate (no critical). The remaining Astro/SVGO selector and DOM advisories concern the build-time dependency chain. Current Workers serve static files and the contact runtime imports only local files, not Astro/SVGO. This reduces external runtime exposure, but the build chain remains affected. Do not process untrusted SVG/HTML or install arbitrary packages into the build. Re-run audit before release and review patched compatible versions; never use automatic major/forced changes. This is risk assessment, not a declaration that the advisories are resolved.

## Batch 1 — after Cloudflare zone is Active (operator)

Do these account changes together and record their verification status. Do not send test leads or publish production yet.

1. Open Cloudflare dashboard and confirm `zivitlaw.co.il` is Active. Confirm nameservers, DNSSEC consistency and existing DNS records. Do not add a dummy origin IP or change existing mail records.
2. Compute → Email Service → Email Sending → Onboard Domain → select zivitlaw.co.il. Confirm DNS records and onboarding status. Cloudflare may add bounce-domain MX/SPF, DKIM and DMARC; only approve actual required changes after review. Keep the verified destination `zivit.law@gmail.com`. Sending to one verified destination is supported on the Free plan per current docs; do not purchase a paid plan or enable incoming Email Routing merely for the form. Confirm actual account limits/status.
3. Proposed protected test hostname: `staging.zivitlaw.co.il`, attached as Custom Domain to existing staging Worker `zivit-law` (not a third Worker). Choose one controlled access method before activating: Cloudflare Access, or a temporary WAF Custom Rule scoped **only** to the staging hostname, blocking IPs not on a small approved tester allowlist (including IPv6 where relevant). Free WAF supports a limited number of custom rules. If source IPs are unstable or control cannot be verified, defer real testing rather than exposing the form. Never apply the rule to the production hostname. Verify allowed and denied clients. Disable workers.dev / preview aliases during protected active-form testing or independently confirm no reachable bypass can expose/submit the active form; noindex is not protection. The test method and hostname are proposals, not configured resources.
4. Register separate custom-hostname Turnstile widgets (test hostname and production apex). Save public keys separately and set runtime secrets directly in the matching Worker; never put secret values in Git, chat or build variables. Confirm hostname/action match. Configure separate rate-limit namespaces and email binding restrictions in the reviewed runtime config. Runtime CONTACT_ENABLED starts false. Production Worker remains unprovisioned until approved.
5. Verify MFA/account access, provider data processing/logs/retention and mailbox handling, with Zivit's review. Do not use real client data for tests.

## Batch 2 — controlled contact integration

- Prepare one reviewed custom-domain staging build/config, based on the dry-run shape but with actual scoped host, sender, allowed recipient, namespace and secret binding. Do not copy the synthetic config or raw build command into production. Keep noindex and no sitemap. While integrating, ensure future commits cannot automatically switch protected staging back to the static build or remove protective settings without review.
- Confirm disabled API, DNS/TLS, access restrictions (including alias bypass), no-store API headers, CSP and absence of analytics. Activate runtime contact only for the protected test with synthetic data, then test accepted/invalid/expired, rate limit, duplicate, service failures, keyboard/mobile and actual delivery to Gmail, including spam and provider status. Mail acceptance does not prove delivery. Disable contact again or leave it protected until release; record results and rollback/disable procedure.
- Final release build/config must be scoped to the canonical apex `https://zivitlaw.co.il`, not a staging hostname. It must remove approved preview banners and draft-only wording **only after** the final policy/marketing copy is approved; verify sitemap, canonical/OG, JSON-LD, headers, 404, redirect(s), form runtime, privacy disclosure, and ensure policy pages remain navigable. The local release-review presentation (below) removes preview notices and uses proposed public wording. Raw indexable builds remain NOT a release mechanism. Confirm final content and real provider/accessibility checks before using the approved release gate.

## Batch 3 — explicit launch approval

- Zivit approves photos, site content and policy/accessibility final wording; user approves readiness and identified exceptions; no unreviewed claims.
- Merge staging → main only after green CI and launch approval. Revalidate the exact merged commit; record source SHA, artifact checks, Worker version and rollback procedure. Deploy manually from main to a separately reviewed production Worker/config, attach canonical domain, verify HTTPS and preferred www redirection. Avoid a permanent third environment.
- Confirm production homepage indexability, noindex on staging and error pages, email delivery, headers and reachability externally. Submit sitemap/Search Console only after successful checks. If failure occurs, disable contact or roll back production version and recheck. Analytics/advertising remain a separate later project.

Official documentation checked 31 December 2026:
- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/email-service/configuration/send-bindings/
- https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
- https://developers.cloudflare.com/turnstile/reference/content-security-policy/
- https://developers.cloudflare.com/waf/custom-rules/
- https://developers.cloudflare.com/workers/best-practices/

## Release presentation and approved artifact commands

`npm run verify:release-review` builds the proposed final presentation and complete SEO locally in ignored `.wrangler/release-review/assets`. The canonical/OG/sitemap use the purchased apex, with noindex for secondary/error pages. The synthetic key and disabled, unrouted Worker dry-run configuration deliberately cannot send real email or expose a host. All draft-only banners are hidden for review; the illustrative-office caption and free initial call remain. The normal build remains test-only. The local indexable artifact is NOT deployable with the default config.

Final release preparation (never execute before the prerequisites and explicit launch approval):
```sh
# From a clean checkout of the approved main commit.
# Supply ONLY the public production widget key, never its secret.
RELEASE_APPROVED_SHA=<approved-main-commit-sha> \
RELEASE_CONTACT_VERIFIED=true \
RELEASE_TURNSTILE_SITE_KEY=<separate-public-production-site-key> \
RELEASE_FROM=forms@zivitlaw.co.il \
RELEASE_RATE_LIMIT_NAMESPACE=<confirmed-unique-numeric-id> \
npm run build:approved-release
```
The command checks clean main, exact explicitly approved SHA, contact verification flag, matching canonical origin and production inputs; it builds and validates the approved presentation and generates an ignored production routing/bindings config in `.wrangler/release-approved/wrangler.jsonc`. It runs Wrangler with **--dry-run only**, strips Cloudflare credentials from the subprocess, and does not deploy. The real sender, recipient, namespace, Turnstile widget and domain must be confirmed in the account; an environment flag is an operator assertion, not proof of actual tests. Sender forms@zivitlaw.co.il is proposed and must be onboarded before launch. Real production secret must be configured in the production Worker before accepting traffic; do not use staging secret. The generated production config enables runtime contact and attaches the apex, so never run live deploy while any verification or launch approval is missing. No live deployment command is run by this repo script. At launch, verify exact version, route and rollback target and manually release using the reviewed config under the correct Cloudflare account. Verify the actual production form immediately, disable it and adjust UI or roll back on failure.

- Proposed final text and approval checklist: [FINAL_CONTENT_REVIEW.md](FINAL_CONTENT_REVIEW.md).
- Routine maintenance/incident/rollback: [MAINTENANCE.md](MAINTENANCE.md).
