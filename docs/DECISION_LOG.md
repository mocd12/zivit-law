# Zivit Law — decision log

Consolidated 2026-12-31 from approved conversation decisions and reviewed source. This log records decisions rather than proposed designs or legal conclusions. See [status](PROJECT_STATUS.md) and [open items](OPEN_ITEMS.md). New decisions should identify date, owner, rationale and consequences.

| ID | Decision | State / consequence |
|---|---|---|
| D01 | Custom-code static Hebrew RTL one-pager (Astro); no Wix/WordPress. | Approved. Lightweight, version-controlled, minimal dependency and runtime surface. |
| D02 | GitHub mocd12/zivit-law and Cloudflare Workers, domain zivitlaw.co.il registered at MyNames, Cloudflare DNS. | Implemented. Public repo: no secrets or client data. Prefer existing infrastructure and no new paid services without approval. |
| D03 | Two environments, not an additional permanent preproduction environment: staging branch → zivit-law; main → zivit-law-production. | Implemented. Candidate artifact is local/CI only; production manual exact-SHA release using scoped token via GitHub Actions. |
| D04 | Keep staging noindex; temporarily allowed public, synthetic-only contact test without paid Zero Trust or IP allowlist. | Approved for bounded test only. Test cutoff remains configured; not permission for live personal-data collection on staging. Noindex is not access control. |
| D05 | Minimize deployment rounds and redundant tests; do not use automated browser checks unless explicitly requested. | Ongoing working agreement. Targeted CI/local tests as appropriate, manual real-device acceptance and production smoke checks for meaningful changes. No deployment for documentation alone. |
| D06 | Design Option A retained as reference, refined A2/A3 chosen; ZC logo, navy/gold/light palette, less dominating blue; headline “ליווי משפטי. אופק כלכלי חדש.” | Implemented on primary site. Card has independent composition and omits headline. |
| D07 | Represent individuals only: insolvency/economic rehabilitation, debtor representation, debt settlements, enforcement, existing proceedings and pre-procedure advice. | Approved. Nationwide scope but not a promotional “שירות בכל הארץ” bullet. No corporate focus or guarantees. |
| D08 | Third-person biography; LL.B. Netanya 2017, licensed since 2019, eight years working in trustee office including accompanying proceedings and court appearances. | Approved copy direction. Do not imply appointment as trustee, eight years licensed, reviewing claims/rehabilitation plans or preparing debtor periodic reports. |
| D09 | Two supplied professional images; no office address until one exists. | Implemented visual direction. Portray illustrative setting honestly; publication/rights and final claims review remain open. |
| D10 | Single primary CTA to WhatsApp for initial consultation scheduling; initial introductory call free, professional meeting paid; remove paid-meeting sentence under contact form. | Implemented. Direct phone/email links stay; form delivery email only, no WhatsApp form notification. |
| D11 | Form collects name and phone only; restricted recipient dedicated free Gmail; no database, CRM, free-text legal/financial details or customer records in repo/logs. | Implemented via Worker, Turnstile, rate limiter and Cloudflare Email Sending. Staging/prod separate widgets/secrets; user confirmed mail received. |
| D12 | Turnstile compact/managed interaction rather than a prominent permanent challenge; retain server-side verification. | Approved/implemented via merged PR #9; no bypass of anti-abuse check to improve design. |
| D13 | Privacy/accessibility pages and minimal disclosure, proposed non-client 90-day post-closure retention workflow. | Draft/implementation direction; final legal and operational sign-off still open, not certification. |
| D14 | Defer analytics, organic growth strategy and Instagram/Facebook/Google paid advertising until website online; separate technical prerequisites from campaign strategy. | Approved. No tracking pixels, spend or sensitive audience profiling activated by default. |
| D15 | Digital card separate subdomain card.zivitlaw.co.il, design M1, no QR, no website headline; direct contact actions/vCard. | Approved and implemented on separate digital-card branch/Worker; noindex. Final iPhone/action acceptance open. |
| D16 | Keep main website and future office client-management/signatures system independent. | Scope separation. No client case data, documents or signing infrastructure in this public marketing repo. |

| D17 | Remove the visible illustrative workspace caption from the hero photograph (2027-01-01, user approved). | Keep the photograph and its descriptive alternative text; no new claim or office address. Final professional presentation review remains open. |

Documentation maintenance: use a docs-only branch/PR, defer merge to next normal staging cycle where necessary, avoid production deploy. Historic implementation evidence remains in original commits and QA notes.
