import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { htmlFiles, staticCsp } from './security-headers.mjs';

const STAGING_ORIGIN = 'https://zivit-law.zivit-law.workers.dev';
export function stagingEnv(env = process.env) {
  if (env.CONTACT_FORM_ENABLED !== undefined && env.CONTACT_FORM_ENABLED !== 'false') {
    throw Error('Staging build refuses active contact form');
  }
  if (env.SITE_INDEXABLE !== undefined && env.SITE_INDEXABLE !== 'false') {
    throw Error('Staging build refuses SITE_INDEXABLE other than false');
  }
  if (env.SITE_URL !== undefined && env.SITE_URL !== STAGING_ORIGIN) {
    throw Error('Staging build refuses a different SITE_URL');
  }
  return { ...env, CONTACT_FORM_ENABLED: 'false', SITE_INDEXABLE: 'false', SITE_URL: STAGING_ORIGIN, ASTRO_TELEMETRY_DISABLED: '1' };
}

export async function validateStaging(dir) {
  const headers = await readFile(join(dir, '_headers'), 'utf8');
  const robots = await readFile(join(dir, 'robots.txt'), 'utf8');
  if (!/^\/\*\r?\n(?:[ \t]+[^\n]*\n)*?[ \t]+X-Robots-Tag: noindex, nofollow\r?$/m.test(headers)) throw Error('Staging HTTP noindex missing');
  if (!headers.includes('Content-Security-Policy: ' + await staticCsp(dir))) throw Error('CSP missing or stale');
  if (!/^Allow: \/\r?$/m.test(robots) || /^Sitemap:/mi.test(robots) || /^Disallow: \/\s*$/m.test(robots)) throw Error('Unexpected staging robots.txt');
  try { await stat(join(dir, 'sitemap.xml')); throw Error('Staging sitemap must not exist'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const files = await htmlFiles(dir);
  for (const expected of ['index.html', '404.html']) await stat(join(dir, expected));
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    if (!/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/.test(html) || /rel="canonical"|application\/ld\+json/.test(html)) throw Error('Non-staging HTML: ' + file);
  }
  const home = await readFile(join(dir, 'index.html'), 'utf8');
  if (/data-contact-sitekey|challenges\.cloudflare\.com|<form\b/i.test(home) || !/<fieldset disabled/.test(home)) throw Error('Staging contact form must remain disabled');
  if (!home.includes('property="og:image" content="' + STAGING_ORIGIN + '/brand/social-share.png"')) throw Error('Staging OG image missing');
  if (!(await stat(join(dir, 'brand/social-share.png'))).isFile()) throw Error('Social image missing');
}
