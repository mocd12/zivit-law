# Zivit Law — primary website

Custom Astro one-pager in Hebrew (RTL), based on the approved A2/A3 design. Production: https://zivitlaw.co.il/. Staging: https://staging.zivitlaw.co.il/ (public noindex, not a private site).

## Project handover

- [Project status](docs/PROJECT_STATUS.md) — reviewed release state and evidence.
- [Open items](docs/OPEN_ITEMS.md) — authoritative remaining work and closure criteria.
- [Decision log](docs/DECISION_LOG.md) — approved product, technical and working decisions.
- [Deployment architecture](docs/DEPLOYMENT_ARCHITECTURE.md), [release runbook](docs/RELEASE_RUNBOOK.md) and [maintenance](docs/MAINTENANCE.md).
- [Quality history](docs/QA_RESULTS.md), [content review](docs/FINAL_CONTENT_REVIEW.md), [privacy/accessibility draft](docs/PRIVACY_ACCESSIBILITY_DRAFT.md), [SEO](SEO_SETUP.md) and [contact setup](worker/CONTACT_SETUP.md).

## Development (Node 24)

- `npm ci`, `npm run dev`
- `npm run check`, `npm test`
- `npm run build` — staging-only build gate; does not deploy.
- `npm run verify:production-candidate`, `npm run verify:contact-candidate`, `npm run verify:release-review` — isolated checks/dry-runs, not deploy commands.
- `npm run build:approved-release` — explicit release artifact gate; follow release workflow/runbook, not an ordinary development build.

Copy: `src/content/site.ts`; Astro pages/components/layouts: `src/pages`, `src/components`, `src/layouts`. Worker handling contact: `worker/`. No analytics/pixel rollout approved.

## Deployment

| Environment | Branch | Worker | Deploy |
|---|---|---|---|
| Staging | staging | zivit-law | Cloudflare Git integration: npm run build; npx wrangler deploy |
| Production | main | zivit-law-production | Approved manual GitHub Actions workflow (exact main SHA) |

The production candidate is a local/CI artifact, not a third environment. Staging's temporary synthetic contact window is time-limited and must not accept real leads. Production contact uses Turnstile and sends to the verified office Gmail destination. The production form was successfully tested by the operator at launch.

Use feature branches → staging PR → approved staging-to-main PR → explicit production release only as needed. Batch updates. Do not trigger production release for documentation alone. Automated browser testing only on explicit request. Never commit credentials, client records or private operational evidence.

The digital business card is a separate product on the `digital-card` branch / separate Worker: https://card.zivitlaw.co.il/. Do not merge it into this website.
