# Contact intake — current production and staging

Updated 2026-12-31. Production form deployed; operator reported successful email receipt in office Gmail, and staging synthetic test previously succeeded. See [project status](../docs/PROJECT_STATUS.md), [open items](../docs/OPEN_ITEMS.md) and [release runbook](../docs/RELEASE_RUNBOOK.md).

- Production Worker zivit-law-production uses the apex origin, separate production Turnstile public key and runtime secret, restricted Cloudflare Email Sending destination, runtime-specific rate limiter, and approved release artifact. Do not store runtime secrets in build variables, files, git or chat.
- Staging Worker zivit-law uses separate runtime config and a synthetic-only integration test window with cutoff 2026-12-31T10:30:00Z. After cutoff it is intended to reject contact submissions; UI/runtime alignment is OPS-03. Never allow real inquiries in staging; no new test window without approval.
- No CRM/database/WhatsApp form notification. Name and phone only, same-origin JSON POST; no client-supplied recipient, subject, sender; no application logging of form data. Use direct contact fallback on failure.
- When changing intake, run relevant mocked tests and targeted candidate checks; verify one fictional real submission on approved release and observe inbox receipt. Do not automatically retry a send with uncertain delivery. The previous test does not prove future delivery; do not retest for Markdown alone.
- Current executable config and code are authoritative. The historical API contract and safety notes below are preserved for reference; prior inactive-form and domain prerequisites are superseded by launch. Do not deploy the illustrative configuration below.

## Historical implementation / API contract (prelaunch)

# Contact intake — development foundation (not active)

One recipient only: `zivit.law@gmail.com`. No WhatsApp notifications, no CRM, no database, no external mail API key. Current public A3 continues to show a disabled form. The files in this branch do not alter the active Wrangler configuration.

## Prerequisites

- Purchase domain and use Cloudflare DNS, then confirm the current Email Sending domain requirements in the dashboard.
- Onboard the sending domain in Cloudflare Email Service (currently Beta); verify the destination `zivit.law@gmail.com` with the mailbox owner's approval. Review DNS authentication records and service availability/privacy.
- In Turnstile create a managed widget limited to the approved website hostname, obtain site key and secret. Keep the secret in Cloudflare Workers secrets, not GitHub or client code.
- Review privacy/notification language, handling of personal inquiries and retention of email, MFA and access controls. Final content and launch authorization required.
- Reserve a unique numerical rate-limit namespace for this account (not shared with other projects).

## Proposed Worker configuration (merge only after prerequisites)

```jsonc
{
  "main": "./worker/index.ts",
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "404-page",
    "run_worker_first": ["/api", "/api/*"]
  },
  "vars": {
    "CONTACT_ENABLED": "false",
    "CONTACT_ORIGIN": "https://YOUR-DOMAIN",
    "CONTACT_FROM": "forms@YOUR-DOMAIN"
  },
  "ratelimits": [{
    "name": "CONTACT_RATE_LIMIT",
    "namespace_id": "12345",
    "simple": {"limit": 5, "period": 60}
  }],
  "send_email": [{
    "name": "EMAIL",
    "destination_address": "zivit.law@gmail.com",
    "allowed_sender_addresses": ["forms@YOUR-DOMAIN"]
  }]
}
```

This illustrative example must not be deployed as written. Keep the existing public staging Worker on dist. A separate custom-domain Worker with the enabled form must point to dist-contact (the output selected by CONTACT_FORM_ENABLED=true), never dist or dist-production. A static-only indexable build without a form uses dist-production. The hostname, sender, namespace number, and enabled flag are placeholders. Keep `CONTACT_ENABLED=false` until all checks pass. Known Cloudflare preview domains are rejected even when enabled; integration-test with mocks until a real approved host exists. Retain existing Worker name, compatibility date, and noindex headers during staging. Configure `TURNSTILE_SECRET` using the Worker secret mechanism. Do not send real emails in local tests; use mocks.

## API contract

POST same-origin `/api/contact`, JSON, only:

```json
{"name":"Test Person","phone":"050-1234567","token":"<turnstile-token>","website":""}
```

`website` is an optional honeypot field. Reject unexpected keys, invalid fields, oversize bodies (4 KiB), cross-origin and missing Cloudflare client IP. Turnstile hostname and action `contact` must match; rate limiter is additional protection and not a globally exact quota. Allow valid Israeli landline/mobile formats. No client-supplied recipient, sender or subject. No client input in mail subject or headers. The body read is bounded to 5 seconds / 4 KiB (including Content-Length early rejection); rate limit, Turnstile and email waits are bounded to 3, 8 and 10 seconds. A timed-out send may still complete at the provider; never retry automatically. All API replies use no-store/noindex and nosniff. No logging of form values, tokens or IP in application code. Cloudflare and Gmail may have their own processing, logging and retention; review these separately.

Returns JSON code with status 202 accepted (provider accepted message, not guaranteed delivery), 400 invalid fields/request, 403 origin/verification, 408 request read timeout, 413 oversized, 415 unsupported media type, 429 rate limit, 502 uncertain delivery, 503 unavailable, 405 method. No automatic resend on 502; ambiguous delivery can result in a duplicate if visitor retries. Turnstile token is single-use but no durable idempotency key is persisted. UI must disable submit while pending, reset widget after unsuccessful verification/submission, and provide alternate telephone/WhatsApp contact on failure.

## Remaining integration

The opt-in form, client-side validation/status region, Turnstile action and same-origin JSON POST are implemented and covered by mocked tests. They remain disabled in the public staging build. Never send form values to analytics. Verify the generated CSP and real Turnstile, error and success behavior on the approved custom-domain test deployment. Link approved privacy statement. Enable form only alongside valid config and consent to launch. Confirm that accepted messages reach the Gmail inbox (including spam check) and review Email Service activity: acceptance, delivery and bounce/rejection are distinct. Test failure cases, mobile and keyboard access. Testing at real scale, quotas and abuse protection is outstanding.

## Run development tests

`node --test tests/contact.test.mjs` — mocked verification and mail transport; never sends network requests or personal data.

References: 
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/email-service/observability/logs/

## Staging widget registration and UI integration (2026-12-30)

The mailbox owner reported verifying `zivit.law@gmail.com`. Staging Turnstile widget `zivit-law-contact-staging` is registered for `zivit-law.zivit-law.workers.dev`; its public identifier is tracked in `src/config/contact-form.ts`. The secret must be entered directly in the dashboard (Workers & Pages → zivit-law → Settings → Variables and Secrets → Add → Secret → `TURNSTILE_SECRET`), never in source, chat or build variables. Do not set `CONTACT_ENABLED=true`. Registration alone does not enable the form or prove the key works.

The opt-in client component uses explicit rendering and `action: contact`, bounded same-origin JSON POST, no logging or persistence, no automatic resend, and resets challenges after failures. The CSP allows the Turnstile script/frame origin only for the opt-in form. Normal `npm run build` refuses `CONTACT_FORM_ENABLED=true`; the public preview retains the disabled mockup and the API remains unbound. The Worker still rejects preview domains. No public test lead collection or mail is enabled.

Future custom-domain integration uses `CONTACT_FORM_ENABLED=true`, `SITE_URL=https://<approved-domain>` and `TURNSTILE_SITE_KEY=<separate-custom-domain-public-key>` with `npm run build:raw` (output `dist-contact`, never `dist`). This is not a deploy command. A real custom-domain widget and privacy text, matching Worker origin/secret/bindings and a separate explicitly reviewed deployment configuration are required. For a noindex integration build keep `SITE_INDEXABLE=false`. Do not use the staging site key for the custom domain. Tests use synthetic keys and mocked browser/transport; real Turnstile and Gmail delivery remain unverified. Cloudflare documentation as of Dec 29 requires sending-domain onboarding; no-domain sending is not assumed available.

## Offline integration gate (31 December 2026)

Run `npm run verify:contact-candidate` for isolated synthetic active-form HTML/CSP, actual Worker bundle and binding schema dry-run. It writes only under ignored `.wrangler/contact-candidate/`, with no routes, no real secret, no remote binding, reserved .example origin and runtime API disabled. Never deploy the generated config. Browser QA with intercepted verification and email is documented in [QA results](../docs/QA_RESULTS.md). For actual account configuration after domain activation see [release runbook](../docs/RELEASE_RUNBOOK.md). The real test remains blocked until domain, sender, restricted staging access and separate secrets/keys are verified.
