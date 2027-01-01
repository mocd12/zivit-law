# Zivit Law — project status and handover

Review date: 2026-12-31. Scope: primary one-page website; the digital business card is a related, separately deployed product. This is the current entry point for future work. See [open items](OPEN_ITEMS.md), [decisions](DECISION_LOG.md), and [release runbook](RELEASE_RUNBOOK.md).

## State at review

| Area | State / evidence |
|---|---|
| Primary website | Production release completed. [Production workflow run 52971865978](https://github.com/mocd12/zivit-law/actions/runs/52971865978) succeeded; user reported submitting the production form and receiving the email. No fresh live-site test was performed for this documentation review. |
| Domain | zivitlaw.co.il registered with MyNames and Cloudflare zone activated (operator confirmation). Apex is the intended canonical production URL: https://zivitlaw.co.il/. Actual DNS/redirect/indexing matrix still requires targeted confirmation. |
| Source | Public repository; reviewed main `f753a106e07159cf103341e389d059c409bdad3f` and staging `1ec26385e3b9b2ac899b7a30d590592b40dc561d` had identical trees. PRs #1–#11 merged at review; no open PRs/issues before this documentation work. |
| Staging | https://staging.zivitlaw.co.il/ mapped to Worker `zivit-law`; separate staging branch, automatic Cloudflare deployment on staging changes. Synthetic contact test succeeded per operator. The configured cutoff is 2026-12-31T10:30:00Z; runtime is intended to reject submissions thereafter, not independently re-tested. Public noindex is not authentication. |
| Production | Worker `zivit-law-production`. Manual GitHub Actions release from approved main SHA, scoped deploy credential, not Cloudflare automatic production builds. Dedicated Turnstile widget/secret and restricted email destination. |
| Contact | Name and phone only, server-side Turnstile verification, rate limiting, Cloudflare Email Sending → dedicated office Gmail. User confirmed receipt in staging and production. No database/CRM or WhatsApp notification. Separate phone, WhatsApp and email links remain available. |
| Content / design | A/A2 evolved into A3; Hebrew RTL one-pager, ZC navy/gold/neutral branding, approved headline and third-person biography. Two supplied images used; user approved removing the visible hero caption on 2027-01-01. Illustrative office must not be represented as a physical office. Mobile design approved; specific final desktop, legal, photo and accessibility sign-off evidence remains to be recorded. |
| SEO / privacy | Production profile is intended to be indexable with apex canonical, sitemap and structured data; verify delivered outputs and Search Console, not simply build flags. Privacy/accessibility drafts exist; not a certification or independent legal determination. |
| Analytics / advertising | Deferred deliberately until launch. No production marketing pixels or paid campaigns approved. Revisit separately after operational and privacy review. |
| Digital business card | Separate branch `digital-card` and Worker `zivit-law-card`; https://card.zivitlaw.co.il/; manual deployment. Linux DNS and HTTPS 200 confirmed by operator; final iPhone and action acceptance outstanding. Keep source and deployment separate. |

## Evidence boundaries

- Repository and workflow records were inspected; user-reported setup, production form submission and Gmail receipt are accepted as dated operator evidence, not ongoing service guarantees.
- Existing [QA results](QA_RESULTS.md) are historical local/CI lab results, not real production user data or a legal accessibility compliance assessment.
- This documentation review does not change runtime configuration, deploy, rerun browser tests, inspect private mail, or verify current provider account settings.
- No new credentials, personal inquiry data, private commercial documents or provider account IDs should be added to this public repository.

## Resume here

1. Open [OPEN_ITEMS.md](OPEN_ITEMS.md), choose the next P1 item that is relevant to the next planned change, and record its evidence when closed.
2. Review [DECISION_LOG.md](DECISION_LOG.md) before proposing changes to scope, infrastructure or acquisition strategy.
3. Use [maintenance](MAINTENANCE.md), [release runbook](RELEASE_RUNBOOK.md), and [contact setup](../worker/CONTACT_SETUP.md) for an operational change.
4. Batch related code changes into one staging PR. A documentation-only PR may remain unmerged until a planned staging deployment; do not trigger a production release merely to update Markdown.
5. Keep implementation details in git and sensitive incident/retention/account evidence in a private operational record, with only a sanitized status here.
