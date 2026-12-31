# Zivit Law — maintenance and recovery

31 December 2026. For the approved two-environment model. Initial production deployment completed and operator confirmed contact mail receipt. Current status and open follow-ups: [PROJECT_STATUS.md](PROJECT_STATUS.md) and [OPEN_ITEMS.md](OPEN_ITEMS.md). No marketing instrumentation is included.

## Normal updates

For documentation-only changes, use one PR and defer merging to the next planned staging deployment; no production release or new live contact test is needed.

1. Branch from the latest staging commit. Batch related changes; never add secrets/client data to the public repository. Before the PR use Node 24, npm ci if needed, and run npm run build. For changes affecting the release profile, run npm run verify:release-review; for intake changes run npm run verify:contact-candidate; automated browser testing only if explicitly requested.
2. Open one PR to staging. Require the verify job before merge. The existing Cloudflare Git integration deploys staging; verify the actual build/deployment and smoke test the public test URL. Staging must remain noindex and closed to real lead collection; its synthetic contact cutoff is time-bounded. Keep the UI consistent with runtime availability.
3. For an approved production update, verify the content and relevant provider tests, then use a PR from staging to main. Do not merge main merely to test a visual change. The production build is intentionally manual; see RELEASE_RUNBOOK.md. Record the exact merged SHA, Worker version, time, release scope, verifier and previous healthy version in a private operational record when needed.
4. After release, check HTTPS, canonical host/redirects, HTML/metadata, contact behavior, static assets and 404; confirm no staging/preview hostname became indexable. Only test leads with synthetic data. Confirm real delivery in Gmail; accepted is not delivered. Don't inspect customer inquiries in CI or include them in issue reports.

## Incident triage

- Page error: compare deployed version to approved commit, inspect Cloudflare deployment status and browser errors, verify DNS/TLS and assets.
- Form issue: stop new submissions if delivery is uncertain; keep phone/WhatsApp/email contact alternatives available. Check provider status and sanitized error codes, verify email activity/receipt and use fictional data. Avoid automatic resend of an uncertain request. Do not put request bodies, phone numbers, emails, tokens, or IP addresses in GitHub or public monitoring.
- Secret compromise: disable affected intake, revoke/rotate in provider dashboard, verify isolation and delivery; rolling back code does not revoke exposed secrets.
- DNS issue: inspect Cloudflare zone and registrar, never delete records blindly or switch nameservers as a first response.

## Rollback

Use the relevant Worker only (staging or production). In Cloudflare dashboard: Workers & Pages → Worker → Deployments → select previously verified healthy version → Rollback. Verify version and external behavior after propagation. Wrangler rollback is also supported, but the initial manual dashboard path avoids ambiguity over account or Worker. A rollback sets traffic to the selected version; it does not undo email sends, DNS changes, third-party actions, or repository history, and already loaded pages can request newer assets. If no known healthy production version exists at first launch, remove/unroute the approved production hostname or serve a separately reviewed maintenance response instead of routing traffic to public staging. If the API is failing, disable runtime contact first where appropriate, and promptly ensure the UI does not falsely offer a working form. No retry of uncertain mail without checking recipient activity. Align Git history and the next approved release with the selected rollback so a future deploy does not reintroduce the issue.

## Regular maintenance

- Monthly: review Cloudflare account/MFA/permissions, mail processing and 90-day deletion workflow in private records, service health, stale tokens and dependencies. Run npm audit and review compatible fixes; residual advisories require risk review, not blind forced upgrades.
- When changing privacy/analytics: update actual provider inventory, purpose, disclosures and applicable consents; do not introduce advertising tracking without a separate review.
- When changing pictures/content: check alt, licensed/approved assets, responsive layout, claim accuracy, metadata, no personal client information. Do not claim that the illustrative office exists.
- Periodically and after substantive changes: manual device and keyboard/assistive technology checks (automated browser only on explicit request), privacy and accessibility review, test real contact delivery using fictional data.

Reference: https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/
