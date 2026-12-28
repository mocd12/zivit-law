# Zivit Law — website bootstrap

This repository contains an Astro static one-pager infrastructure. The initial page is a non-publication placeholder and not approved website content.

## Local development

Use Node 24 LTS and npm.
- `npm ci`
- `npm run dev`
- `npm run check`
- `npm run build`
- `npm run preview`
- `npm run cf:dev` (after building)

## Cloudflare Workers Builds

Connect the private GitHub repository through the Cloudflare dashboard. Select only this repository in the GitHub App permissions.

| Setting | Value |
|---|---|
| Worker name | zivit-law |
| Production branch | main |
| Root directory | repository root |
| Node build variable | NODE_VERSION=24 |
| Build command | npm run build |
| Deploy command | npx wrangler deploy |
| Preview builds | enabled |
| Preview command | npx wrangler preview |

Wrangler serves `dist/` as static assets. No Worker script or paid plan is required for the initial site.

PR previews and workers.dev URLs may be publicly reachable. Never add client information or secrets. Both robots.txt and the document metadata prevent normal indexing but do not provide access control. Remove the production indexing blocks only when the site is approved, and protect or disable previews separately.

Use branches and PRs for subsequent changes. Do not commit secrets or personal data.
