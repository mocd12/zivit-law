# Zivit Law – digital business card (M1)
Standalone static card. No dependencies, credentials, backend, database, analytics or tracking. The existing main and staging Workers are not used. This directory is deployed from the dedicated digital-card branch, not merged into main.
 
## Deploy
From this directory, using an authorized Cloudflare CLI session:
```sh
npx wrangler deploy
```
The configuration creates/updates only zivit-law-card and binds card.zivitlaw.co.il. Check the account and domain shown by Wrangler before approving any action. Do not reuse the production-only token. Alternatively upload a ZIP containing only the contents of public through Workers & Pages, name the Worker zivit-law-card, then attach the custom domain card.zivitlaw.co.il. Keep preview and workers.dev disabled after attachment.

## Acceptance
On a real phone open https://card.zivitlaw.co.il/; check contact save, phone, WhatsApp, email, link and Share. No contacts are transmitted by this card. Native sharing and vCard handling depend on device/browser.
