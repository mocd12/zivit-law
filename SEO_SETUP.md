# SEO technical setup — approved design, implementation branch

## Scope and defaults
- Astro static build, no added dependencies or runtime JS, no analytics/ads/accounts, no change to page body, stylesheet or form.
- Existing staging Worker configuration stays unchanged: it deploys **dist/**, never dist-production/.
- SITE_INDEXABLE defaults to false regardless of NODE_ENV; SITE_URL is optional in staging. Both are process environment variables at build time (do not rely on Astro .env loading).
- Default staging emits noindex,nofollow in HTML and _headers, allows crawling so search bots can see noindex, and omits sitemap, canonical and JSON-LD. This is not access control. Anyone with the preview URL may see the site.
- When staging SITE_URL is supplied, the sharing card uses absolute URLs. Without it, title/description are emitted but absolute image/URL tags are intentionally omitted.
- The 1200×630 PNG is a raster adaptation of the existing approved brand lockup (public/brand/logo-dark.svg), not a new logo design.

## Build and test
```sh
npm ci
npm run check
node --test tests/seo.test.mjs
npm run build
# Optional staging social preview (still noindex):
SITE_URL=https://zivit-law.zivit-law.workers.dev npm run build
# LOCAL TEST ONLY; example is a reserved synthetic hostname, never deploy:
SITE_INDEXABLE=true SITE_URL=https://zivit-law.example npm run build
```

The indexable build writes **dist-production/**; it deliberately does not overwrite staging. It validates an HTTPS DNS origin and rejects known preview suffixes, localhost and invalid origin forms. This is syntactic validation, not domain ownership verification. It emits canonical, sitemap and Organization/Person JSON-LD on home. 404 has noindex in HTML and noindex for explicit 404 paths in _headers. The 404 error status and response headers for unknown paths must be verified on the deployed production host. The production build still includes the A3 staging banner and disabled form; it is an infrastructure test, **not a launch-ready build**.

## At launch (not done; require approval)
1. Purchase/verify real domain, choose canonical host. Register the domain in Cloudflare, configure DNS/TLS and redirects. Create a separate production Worker/config; point assets.directory at dist-production; set workers_dev=false and disable all preview URLs (including custom-domain previews); only the canonical host should serve this artifact. Do not change the staging Cloudflare build to serve it. Check no other hostname can serve indexable HTML. No live production config is included until the real domain and approval exist.
2. Merge the contact branch separately and complete secure email delivery, Turnstile, client form, privacy and accessibility; approve desktop, actual photo, copy, branding and staging notice removal. Keep the form disabled until real delivery testing.
3. Build with SITE_INDEXABLE=true and SITE_URL=<approved HTTPS origin>; deploy separately only after launch approval. Verify HTTP 200 home, redirects, unknown path HTTP 404, noindex on staging and errors, index/follow only on canonical domain, correct absolute sitemap and OG image. Check response headers and cache. API responses must not be indexable; test after integration. Validate JSON-LD and sharing previews. Do not use staging SEO results as production results.
4. Create Search Console property, verify DNS, submit sitemap, request indexing after approval. No analytics, pixels, CAPI or ads added.
5. Defer broad marketing strategy to post-launch.

References:
- https://docs.astro.build/en/reference/integrations-reference/
- https://developers.google.com/search/docs/crawling-indexing/block-indexing
- https://developers.cloudflare.com/workers/previews/custom-domains/
