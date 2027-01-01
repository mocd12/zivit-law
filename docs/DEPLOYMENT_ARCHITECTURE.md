# Zivit Law — deployed two-environment architecture

Current as of 2026-12-31. [Project status](PROJECT_STATUS.md) | [Open items](OPEN_ITEMS.md) | [Release runbook](RELEASE_RUNBOOK.md).

| Property | Staging | Production |
|---|---|---|
| Git branch | staging | main |
| Worker | zivit-law | zivit-law-production |
| Intended hostname | staging.zivitlaw.co.il | zivitlaw.co.il |
| Deployment | Cloudflare Git integration; npm run build; npx wrangler deploy | Explicit GitHub Actions workflow dispatch; approved exact main SHA |
| Indexing | noindex, public (not access control) | approved release profile intended indexable |
| Contact | Synthetic-only integration, configured cutoff 2026-12-31T10:30:00Z; expected closed after cutoff | Live name/phone intake, verified office Gmail recipient |
| Credentials | Separate runtime Turnstile secret/widget, build token | Separate runtime Turnstile secret/widget and scoped GitHub deploy secret |
| Preview | Not a release target; never collect real leads | Release configuration disables workers.dev and preview URLs |

The repository tree includes staging `wrangler.jsonc` and a separate production-candidate configuration. Default build cannot create an indexable production artifact. The production release workflow generates its approved config, validates target Worker and origin, and omits routes from its generated deployment config; custom domains/DNS are managed explicitly in the Cloudflare dashboard. Do not change DNS or replace dashboard routes as part of routine code deployment. Never use a production deployment token for staging/card. The candidate build is not separately hosted preproduction.

## Contact data flow

Browser → same-origin /api/contact → Worker validation/rate limit/Turnstile server verification → Cloudflare Email Sending → dedicated office Gmail. Only name and phone, no database, CRM or WhatsApp notifications. Provider acceptance is not inbox delivery; operator confirmed inbox receipt in staging and production during launch. No private inquiry data in git or CI. Separate direct contact options remain available.

Observability is disabled in the approved release configuration; review actual provider data processing and retention separately. Runtime flags and allowed origin must match the generated artifact; never use placeholders or test keys in an approved release. Recheck exact current config if changing it. Keep staging closed to real submissions.

## Change path

Feature branch → PR to staging → verification and automatic staging build on merge → relevant manual acceptance → PR staging to main → approved workflow dispatch. Production main merges do not automatically deploy production. For rollback, use known healthy version of the correct Worker and align subsequent git release; see [maintenance](MAINTENANCE.md).

Digital card is independently hosted on card.zivitlaw.co.il, Worker zivit-law-card and digital-card branch. No contact API or shared deploy token.

Earlier migration notes are preserved in Git history at reviewed base commit f753a106e07159cf103341e389d059c409bdad3f; the migration has been executed. Current verification gaps are tracked only in OPEN_ITEMS.md.
