# Zivit Law — A2 staging website

Static Astro one-pager in Hebrew (RTL), based on the selected Option A2 design.
The site is a **publicly reachable staging preview**, not an approved launch.
Copy is still subject to Zivit's professional approval. The illustrative office
image must be replaced with an approved portrait. Contact information is not
configured; the disabled contact mockup cannot collect or transmit any data.

## Local development (Node 24)
- `npm ci`
- `npm run dev`
- `npm run check`
- `npm run build`
- `npm run preview`
- `npm run cf:dev` (after building)

Copy lives in `src/content/site.ts`; the page and reusable components live in
`src/pages`, `src/components`, and `src/layouts`. Styles and static assets are
separate. No analytics, external scripts, custom fonts or backend are enabled.

## Cloudflare Workers Builds

| Setting | Value |
|---|---|
| Worker name | zivit-law |
| Production branch | main |
| Root directory | repository root |
| Node build variable | NODE_VERSION=24 |
| Build command | npm run build |
| Deploy command | npx wrangler deploy |

Wrangler serves `dist/` as static assets. The existing GitHub integration
deploys when main changes. The repository is public; never commit secrets,
customer records or personal documents.

`robots.txt`, the document meta tag and `_headers` request no indexing. They
are **not access control**. Remove indexing blocks only after final launch
approval. Before launch: approve all text and assets, configure actual contact
details and secure server-side form delivery, complete privacy/accessibility
review, connect a custom domain, and test all features on desktop and mobile.
