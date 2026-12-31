import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { htmlFiles, staticCsp } from './security-headers.mjs';

import { STAGING_ORIGIN } from './build-targets.mjs';
export function stagingEnv(env = process.env) {
  if (['SITE_RELEASE_REVIEW','SITE_RELEASE_APPROVED'].some(k=>env[k]!==undefined&&env[k]!=='false')) throw Error('Staging refuses release review');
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
  return validateNonIndexable(dir, STAGING_ORIGIN);
}

// Shared gate for isolated, non-indexable, form-disabled builds.
export async function validateNonIndexable(dir, origin) {
  const headers = await readFile(join(dir, '_headers'), 'utf8');
  const robots = await readFile(join(dir, 'robots.txt'), 'utf8');
  // This profile is intentionally closed: only one wildcard rule, all required
  // security headers, no duplicates, detach rules or path-specific overrides.
  const expectedHeaders = [
    '/*',
    'X-Robots-Tag: noindex, nofollow',
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Permissions-Policy: camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy: ' + await staticCsp(dir),
    'X-Frame-Options: DENY',
  ];
  const expectedHeaderFile = expectedHeaders.map((line, i) => i === 0 ? line : '  ' + line).join('\n') + '\n';
  if (headers.replace(/\r\n/g, '\n') !== expectedHeaderFile) {
    throw Error('Invalid non-indexable security headers (including noindex/CSP)');
  }
  if (robots.replace(/\r\n/g, '\n') !== 'User-agent: *\nAllow: /\n') throw Error('Unexpected staging robots.txt');
  try { await stat(join(dir, 'sitemap.xml')); throw Error('Staging sitemap must not exist'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const files = await htmlFiles(dir);
  for (const expected of ['index.html', '404.html']) await stat(join(dir, expected));
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const robotsMeta = [...html.matchAll(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi)];
    if (robotsMeta.length !== 1 ||
        !/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/.test(html) ||
        /rel="canonical"|application\/ld\+json/i.test(html)) throw Error('Non-staging HTML: ' + file);
    if (/data-contact-sitekey|challenges\.cloudflare\.com|<form\b|src=["']\/scripts\/contact-form\.js/i.test(html))
      throw Error('Contact form must remain disabled: ' + file);
  }
  const home = await readFile(join(dir, 'index.html'), 'utf8');
  if (/data-contact-sitekey|challenges\.cloudflare\.com|<form\b/i.test(home) || !/<fieldset disabled/.test(home)) throw Error('Staging contact form must remain disabled');
  if (!home.includes('property="og:image" content="' + origin + '/brand/social-share.png"')) throw Error('Staging OG image missing');
  if (!(await stat(join(dir, 'brand/social-share.png'))).isFile()) throw Error('Social image missing');
}
