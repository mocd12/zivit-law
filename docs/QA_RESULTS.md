# Staging QA — 31 December 2026

Scope: static staging artifact, no production release or real submissions. Baseline: staging merge 947ae2a929bad73a512625a6eb40d7cb0d670a9c. Candidate: native mobile menu disclosure and updated documentation.

## Browser and accessibility checks

- Chromium: home at eight viewport widths (320–1440 px); no horizontal overflow, JavaScript errors, or third-party requests during the tested initial loads. Privacy/accessibility at four widths each.
- No-JavaScript home at 320, 390, 720, 721 and 1440 px: navigation remains reachable; initial header and hero positions match JS-enabled rendering.
- Mobile keyboard Enter opens the disclosure; Escape closes it and returns focus to the toggle; activating a navigation anchor closes the menu and focuses its target with JS enabled. Desktop navigation remains available.
- Automated axe: no reported violations in tested pages; home hero and figcaption contrast required manual review. Reviewed contrast ratios 6.15, 14.29, 6.42, 15.45 and estimated worst-case caption compositing ratio 9.82 for the tested color pairs. Not a comprehensive accessibility audit or certification.
- The initial mobile disclosure is closed in HTML and overlays content rather than expanding the header during JS initialization.

## Performance lab

Lighthouse 13.9.1, local Chromium, three runs per device mode; median values, not real-user metrics. Baseline and candidate measured in the same local QA workflow.

| Metric | Baseline mobile | Candidate mobile | Candidate desktop |
|---|---:|---:|---:|
| Performance | 78 | 98 | 100 |
| Accessibility | 100 | 100 | 100 |
| Best practices | 100 | 100 | 100 |
| SEO | 66 | 66 | 66 |
| LCP | 1.243 s | 1.214 s | 0.258 s |
| CLS | 0.186 | 0 | 0 |
| TBT | 527.5 ms | 158 ms | 0 ms |

Candidate mobile performance runs: 98, 87, 99; TBT 158, 531, 130 ms. The variability means the median is not a guaranteed on-device score. CLS was zero in every candidate run. SEO crawlability is intentionally blocked in staging. No change to production indexing or form activation.

## Remaining release validation

Actual devices (including iOS Safari), assistive technology, final production hostname and network, contact delivery with synthetic data in a restricted test, final approved content/images and privacy/accessibility review. No real client records were submitted. No production release or accessibility certification is implied.
