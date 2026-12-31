# Zivit Law — production release runbook

Updated 2026-12-31 after first production deployment and operator-confirmed contact email receipt. [Status](PROJECT_STATUS.md) | [Open items](OPEN_ITEMS.md) | [Maintenance](MAINTENANCE.md).

Initial release evidence: [successful production workflow](https://github.com/mocd12/zivit-law/actions/runs/52971865978), reviewed main SHA f753a106e07159cf103341e389d059c409bdad3f. Review the actual current main SHA before any later release, not this historical value.

## Normal release sequence

1. Scope and approve a batch of changes. Branch from staging; keep code/assets separate from private records. For relevant code changes run Node 24, npm ci, npm run build; run relevant candidate/release checks for changed features. Do not use an automated browser unless explicitly requested.
2. Open PR to staging. Verification checks do not deploy production. Merging staging triggers its Cloudflare build; inspect the result and perform only relevant acceptance. Keep real leads out of staging. Any synthetic email test requires explicit bounded window approval; previous cutoff 2026-12-31T10:30:00Z.
3. For a production release only, open PR from staging to main. Get explicit scope and release approval, resolve required checks, merge. Main does not automatically deploy production.
4. Open GitHub Actions workflow `.github/workflows/deploy-production.yml`, use workflow_dispatch on main with the exact approved main SHA (consult current workflow input names). The workflow validates the SHA, builds using `npm run build:approved-release`, validates the generated config for zivit-law-production and apex, and deploys using GitHub production environment's encrypted `CLOUDFLARE_PRODUCTION_DEPLOY_TOKEN`. No credential in build source or chat. Public widget key is not the runtime secret. Never substitute staging secrets. Never bypass workflow checks.
5. Verify success and record exact commit / Worker deployment version and rollback reference privately. Confirm relevant functionality once on production; for changes affecting intake, do one fictional test and confirm Gmail receipt. Do not equate provider acceptance/build flag with receipt, and do not send a second lead merely because a documentation file changed.
6. Confirm no change to staging/card exposure, DNS, canonical indexing or client-data flow unless explicitly in scope. Update status and close affected IDs in OPEN_ITEMS.md.

The generated approved release config is under ignored `.wrangler/release-approved/`; do not deploy a dry-run candidate config, edit generated config to bypass release gates, or use the staging deploy command for production. Production routes/custom domain are managed explicitly in dashboard, not overwritten by the normal workflow. Treat the current workflow as the executable source of truth. Production approval flags are not telemetry or independent verification of live mail delivery.

## Documentation-only changes

Open one docs-only PR to staging; merge during the next planned staging cycle (staging branch updates can trigger Cloudflare builds). No production release required. If later cherry-picking docs to another branch, follow the repository's existing PR rules. Do not disable CI or alter workflow solely to avoid a routine verification.

## Failure / rollback

Use [maintenance](MAINTENANCE.md). If contact is failing, stop new submissions where indicated and ensure UI offers alternative direct contact. Do not resend uncertain requests automatically. If production rollback is necessary, confirm selected Worker and last healthy version first; never route production traffic to staging. Store incident details privately, not in GitHub.

Original prelaunch sequence is available in Git history at f753a106e07159cf103341e389d059c409bdad3f. It is no longer a list of launch blockers; all remaining follow-up is in OPEN_ITEMS.md.
