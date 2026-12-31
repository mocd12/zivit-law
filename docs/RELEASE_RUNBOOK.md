# Zivit Law — remaining release sequence

31 December 2026. Preparation only. No DNS, account settings, real delivery, indexing or production deployment is authorized by this document. Keep the existing public staging Worker static until the protected integration test is ready.

## Already possible without DNS

- `npm ci`, `npm run build`, `npm run verify:production-candidate` and `npm run verify:contact-candidate` with Node 24. The last command builds synthetic active-form assets under `.wrangler/contact-candidate/assets` and performs **only** a Wrangler dry-run. It generates an unrouted, disabled test configuration using a reserved .example origin, dummy recipient and no secret or remote binding. Never deploy that configuration.
- CI validates these three gates and never deploys. The manual browser test in `scripts/qa-contact-browser.mjs` exercises the built assets, real application Worker router and actual form script with intercepted/mock Turnstile, rate limiter and email. All application requests are intercepted; no real provider requests or email delivery. Install the optional browser test tooling outside the repository (e.g. in a temporary directory: `npm install playwright-core@1.66.1 @sparticuz/chromium@158.0.1`), then from this repo run `CONTACT_QA_PACKAGE_ROOT=/absolute/path/to/tool-directory node scripts/qa-contact-browser.mjs` on a compatible Linux environment. This is not another persistent environment.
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
- Final release build/config must be scoped to the canonical apex `https://zivitlaw.co.il`, not a staging hostname. It must remove approved preview banners and draft-only wording **only after** the final policy/marketing copy is approved; verify sitemap, canonical/OG, JSON-LD, headers, 404, redirect(s), form runtime, privacy disclosure, and ensure policy pages remain navigable. Raw indexable builds currently contain draft text and are NOT a release mechanism. Implement and review the release gate with the final approved content before publishing.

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
