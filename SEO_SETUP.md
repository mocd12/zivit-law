# Zivit Law — SEO setup and verification

Updated 2026-12-31. The production release is live per operator and successful workflow evidence. Production profile is intended to be indexable; actual search-engine indexation and Search Console setup are not established by this review.

## Current design

- Canonical production origin: https://zivitlaw.co.il/.
- Staging public preview must remain noindex (not access control); digital card also noindex.
- Approved release profile sets canonical, indexability, metadata, sitemap and structured data. Check current implementation in src/config/seo.ts and release-review/build configuration; do not hand-edit generated output.
- Do not create duplicate indexable apex/www/preview versions. Decide and verify www and HTTP redirects with the canonical origin, not by adding duplicate content.
- Keep title, description, FAQ/claims and social preview aligned with verified content. No fabricated office address, testimonials or guarantees.

## Remaining actions

See [OPEN_ITEMS.md](docs/OPEN_ITEMS.md) SEO-01, SEO-02, SEO-03 and OPS-02. Check actual delivered HTTP headers/HTML, canonical, robots.txt, sitemap and structured data; then verify or configure Search Console domain property, submit sitemap and inspect apex URL. A live build does not guarantee any indexation date/ranking.

Advertising and conversion tracking are a separately approved phase: no new pixels or advertising spend, no contact data or case details in analytics events. See MKT-01 through MKT-04.

Historical prelaunch SEO instructions are preserved in Git history at f753a106e07159cf103341e389d059c409bdad3f. For releases use [RELEASE_RUNBOOK.md](docs/RELEASE_RUNBOOK.md), not an independent SEO-only deployment.
