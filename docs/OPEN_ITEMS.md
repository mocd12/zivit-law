# Zivit Law — open items / backlog

Reviewed 2026-12-31. This file supersedes unfinished prelaunch checkboxes in historical notes. It is a working backlog, not a claim that any listed risk is an observed production failure.

Priority: **P0** confirmed outage/security or delivery incident; **P1** near-term operational/quality/privacy follow-up; **P2** improvement/growth after baseline; **P3** deferred/conditional. No confirmed active P0 incident established in this review. All rows below are open or need evidence unless explicitly marked deferred. Close with date, evidence/reference and owner; do not copy client records or secrets into this public repo.

## Production and operations

| ID | Priority | Task | Closure evidence / owner |
|---|---|---|---|
| OPS-01 | P1 | Record the first healthy release and rollback baseline. | Operator: approved main SHA, GitHub run, Cloudflare Worker version, production test receipt confirmation (not mail contents), previous healthy version or maintenance fallback in private runbook. |
| OPS-02 | P1 | Verify canonical routing once, preferably when next needed. | Operator/engineer: HTTPS apex, HTTP redirect, www DNS/redirect decision, no redirect loop or unintended alternate indexable hostname; DNS/TLS status. Do not change DNS just to test. |
| OPS-03 | P1 | Check staging expiry behavior and keep UI aligned. | Engineer: current staging synthetic-test cutoff must fail closed; prevent UI advertising a working form when runtime is closed. No new real-lead staging test; separate explicit approval for a new time-bounded synthetic test. |
| OPS-04 | P1 | Confirm production/staging isolation and branch governance. | Engineer/operator: main and staging rules require PR/verification as intended, separate Workers, secrets/widgets, production deployment remains manual and exact SHA; preview URLs/noindex reviewed. Record result, not tokens. |
| OPS-05 | P1 | Verify production release gates and rollback process. | Engineer: manual approval and actual Gmail receipt remain explicit operator evidence; workflow's release-contact build flag is not independent proof. Consider strengthening attestation on the next substantive change; document rollback steps without performing unnecessary rollback. |
| OPS-06 | P1 | Account security and exposed-credential follow-up. | Operator: confirm previously exposed credentials revoked, replacement confined to approved GitHub environment/Cloudflare runtime, permission scope and MFA/recovery for GitHub/Cloudflare/Gmail/registrar, review unused tokens. Private record only; no secret in git/chat. |
| OPS-07 | P1 | Review dependency/security debt. | Engineer: current audit in next build cycle; historical audit had 2 high, 3 moderate, no critical after a targeted fix. Determine affected paths, compatible upgrades and regressions; record accepted residual findings. No forced major upgrade by default. |
| OPS-08 | P2 | Establish routine domain and service maintenance. | Operator: renewal date/auto-renew and recovery contact, DNS/account ownership, monthly mail deliverability/security/dependency review; public documentation only contains process. |
| OPS-09 | P2 | Define lightweight availability/delivery monitoring. | Engineer: choose low-noise checks for outage, mail quota/bounce/errors; no automatic real lead creation or sensitive logs; document escalation and disable-form fallback. No new paid service without approval. |

## Contact, content, accessibility and legal readiness

| ID | Priority | Task | Closure evidence / owner |
|---|---|---|---|
| UX-01 | P1 | Final real-device desktop/mobile acceptance. | Zivit/operator: one manual checklist covering responsive header/menu, process steps, photos, FAQ, footer, contact links, name/phone entry, compact Turnstile, feedback states; record desktop sign-off. Mobile design previously approved, not substitute for all interactions. No automated browser checks unless requested. |
| UX-02 | P1 | Confirm form resilience and accessible fallback. | Engineer/operator: at next relevant update check validation, keyboard focus/status, blocked Turnstile, duplicate-click prevention, failure/fallback, delivery and spam folder with synthetic data; no automatic resend on ambiguous provider timeout. Existing successful production mail test need not be repeated for Markdown-only changes. |
| UX-03 | P1 | Final copy, photo and claims approval. | Zivit: verify LL.B. 2017, lawyer since 2019, eight years working in trustee office (not claim of acting as appointed trustee or 8 years licensed), approved services/FAQ/no guarantees, right to publish both images, hero image without visible caption (user approved 2027-01-01), and no implied physical office. |
| LEG-01 | P1 | Final privacy notice and intake data flow review. | Zivit: validate actual Cloudflare/Gmail processors, purpose, access, disclosure, handling of rights, retention and any transfer/service-term issues; approve actual pages and form notice. No legal determination made by this review. |
| LEG-02 | P1 | Operationalize retention and deletion. | Office: review and implement proposed 90-day post-closure deletion for non-client inquiries, including inbox/archive/trash as appropriate; document exceptions, retention for clients separately, responsible person and periodic review. Private operational record, no names/phones here. |
| LEG-03 | P1 | Accessibility sign-off for real deployed site. | Zivit/qualified reviewer: determine applicable accessibility obligations/exemptions and accurate statement, test keyboard, screen reader, focus/contrast, zoom/mobile and widget fallback, publish contact for issues. Automated lab score is not certification. |
| LEG-04 | P1 | Review office website advertising and professional presentation. | Zivit: approve wording including initial free call vs professional meeting, practice claims, professional identity, no guarantees and final policies; use real office address only when established. |
| UX-04 | P2 | Field performance/quality review after real usage. | Engineer: investigate actual measured need before adding features; preserve fast static site, image sizing, no unnecessary scripts. Historical Lighthouse lab results are not field metrics. |
| UX-05 | P3 | Add office address/location when established. | Zivit supplies verified address and approves update to site, privacy/accessibility text, metadata and card as applicable; never infer address from picture. |

## Discoverability and marketing (separate phase)

| ID | Priority | Task | Closure evidence / owner |
|---|---|---|---|
| SEO-01 | P1 | Confirm production SEO output and isolation. | Engineer: actual apex HTML and headers allow intended indexing, canonical/sitemap/robots/structured data correct; staging/card noindex, API and error paths appropriately excluded, social preview metadata correct. No automatic browser test required. |
| SEO-02 | P2 | Google Search Console setup and first indexation checks. | Operator: determine existing property status, verify domain ownership via DNS TXT if needed, submit sitemap, inspect apex URL; record status over time. Do not claim indexation or ranking before evidence. |
| SEO-03 | P2 | Content and organic search plan. | Zivit/operator: prioritize search intents for individuals, review service/FAQ copy and metadata, decide whether additional pages are justified; no guaranteed rankings; retain one-page scope until approved. |
| MKT-01 | P2 | Choose measurement architecture. | Operator/engineer: compare Cloudflare Web Analytics / GA4 or no additional instrumentation; decision on purposes, cost, consent, policy and minimal aggregate event schema first. |
| MKT-02 | P2 | Design conversion measurements and privacy safeguards. | Engineer/Zivit: measure navigation/contact intent and non-identifying form-success event only if approved; no name/phone, case details or sensitive identifiers in URLs/events/logs; do not enable enhanced conversions or advertising audiences without separate review. |
| MKT-03 | P2 | Separate paid search/Meta planning. | Operator/Zivit: review platform policies and sensitive financial/legal topics, campaign goals/landing content, budget and approval; no pixels, targeting or spend authorized by this backlog. |
| MKT-04 | P3 | Consider custom-domain mailbox and business presence. | Operator: optional based on workflow and verified business-address eligibility; dedicated Gmail works as approved recipient. No migration until approved. |

## Related product: digital business card (not part of main-site deployment)

| ID | Priority | Task | Closure evidence / owner |
|---|---|---|---|
| CARD-01 | P1 | Confirm iPhone access and full action acceptance. | Operator: open https://card.zivitlaw.co.il/ normally (Linux DNS/HTTPS 200 already confirmed), verify save contact/vCard, sharing, phone, WhatsApp, email and main-site links on real device. Investigate resolver/cache only if still failing. |
| CARD-02 | P2 | Preserve card deployment and maintenance procedure. | Engineer: source kept on digital-card branch, separate Worker and noindex; optionally automate with separate least-privilege credential after approval. No merge into website release, no shared production deploy token. |

## Closed milestones (historical evidence)

- Domain purchase, nameserver propagation, Cloudflare zone activation; staging and production environment separation.
- Staging synthetic contact mail received and production form mail received (operator confirmations); manual production deployment workflow succeeded.
- Main website design/copy iterations, LL.B. correction, paid-consultation note removal, Turnstile widget polish, initial code review and laboratory QA.
- Digital card M1 implementation, custom-domain attachment and Linux DNS/TLS response. Final device acceptance remains CARD-01, not closed.

## Working agreement

One source of truth, one status per item. On a future task, update relevant rows and [project status](PROJECT_STATUS.md); add new material decisions to [decision log](DECISION_LOG.md). Use GitHub issues only if a separate task needs them, to avoid two competing backlogs. Marketing, client-management/signature system and other office infrastructure are separate initiatives. Do not deploy only to change documentation.
