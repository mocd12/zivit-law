import { defineConfig } from 'astro/config';
import { readFile, writeFile, rm } from 'node:fs/promises';
import { releasePresentationMode } from './src/config/release-review.ts';
import { seoConfig } from './src/config/seo.ts';
import { contactFormConfig } from './src/config/contact-form.ts';
import { staticCsp } from './scripts/security-headers.mjs';
import { buildOutput } from './scripts/build-targets.mjs';
import { fileURLToPath } from 'node:url';

const seo = seoConfig();
const intake = contactFormConfig();
const releaseMode = releasePresentationMode();

export default defineConfig({
  output: 'static',
  site: seo.origin,
  // Never overwrite the directory consumed by the current staging Worker.
  outDir: buildOutput(seo, intake, releaseMode),
  integrations: [{
    name: 'zivit-static-seo',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const robots = new URL('robots.txt', dir);
        const headers = new URL('_headers', dir);
        const sitemap = new URL('sitemap.xml', dir);
        const baseHeaders = (await readFile(headers, 'utf8')).trimEnd() +
          '\n  Content-Security-Policy: ' + await staticCsp(fileURLToPath(dir)) + '\n  X-Frame-Options: DENY\n';
        if (seo.indexable) {
          await writeFile(robots, 'User-agent: *\nAllow: /\nSitemap: ' + seo.origin + '/sitemap.xml\n');
          await writeFile(headers, baseHeaders.replace(/^  X-Robots-Tag: noindex, nofollow\r?\n/m, '') +
            '\n/404.html\n  X-Robots-Tag: noindex, nofollow\n/404\n  X-Robots-Tag: noindex, nofollow\n');
          await writeFile(sitemap, '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + seo.origin + '/</loc></url></urlset>\n');
        } else {
          // Public staging: allow crawlers to see noindex, not access control.
          await writeFile(robots, 'User-agent: *\nAllow: /\n');
          await writeFile(headers, baseHeaders);
          await rm(sitemap, { force: true });
        }
      },
    },
  }],
});
