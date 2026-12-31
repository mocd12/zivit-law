import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { validateNonIndexable } from './staging.mjs';
import { validateStaticQuality } from './static-quality.mjs';

import { PRODUCTION_ORIGIN } from './build-targets.mjs';
export { PRODUCTION_ORIGIN };
export const PRODUCTION_CANDIDATE_DIR = 'dist-production-candidate';
export const PRODUCTION_CANDIDATE_CONFIG = 'wrangler.production-candidate.jsonc';

// A candidate build is never a release, regardless of inherited environment.
export function productionCandidateEnv(env = process.env) {
  for (const [key, expected] of Object.entries({
    CONTACT_FORM_ENABLED: 'false',
    SITE_RELEASE_REVIEW: 'false',
    SITE_RELEASE_APPROVED: 'false',
    SITE_INDEXABLE: 'false',
    SITE_URL: PRODUCTION_ORIGIN,
    CONTACT_ENABLED: 'false',
  })) {
    if (env[key] !== undefined && env[key] !== expected) throw Error('Production candidate refuses ' + key);
  }
  if (env.TURNSTILE_SITE_KEY || env.TURNSTILE_SECRET) throw Error('Production candidate expects no Turnstile credentials');
  return { ...env, CONTACT_FORM_ENABLED: 'false', SITE_INDEXABLE: 'false', CONTACT_ENABLED: 'false', SITE_URL: PRODUCTION_ORIGIN, ASTRO_TELEMETRY_DISABLED: '1' };
}

export function validateProductionCandidateConfig(config) {
  // Exact allowlist: no Worker runtime, binds, custom domains, preview hosts,
  // env overlays or build/deployment hooks can silently enter this candidate.
  const expected = {
    $schema: './node_modules/wrangler/config-schema.json',
    name: 'zivit-law-production',
    compatibility_date: '2026-12-28',
    workers_dev: false,
    preview_urls: false,
    routes: [],
    assets: { directory: './dist-production-candidate', not_found_handling: '404-page' },
  };
  if (!isDeepStrictEqual(config, expected)) throw Error('Production candidate config is not the isolated static candidate');
}

// Candidate release inventory is deliberate: any new asset or page requires
// review, to prevent publishing local files accidentally copied from public/.
const CANDIDATE_FILES = [
  '404.html', 'privacy/index.html', 'accessibility/index.html', '_headers', 'brand/favicon.svg', 'brand/logo-dark.svg',
  'brand/logo-light.svg', 'brand/monogram.svg', 'brand/social-share.png',
  'images/zivit-hero-640.webp', 'images/zivit-hero-1120.webp',
  'images/zivit-portrait-480.webp', 'images/zivit-portrait-960.webp', 'index.html', 'robots.txt', 'scripts/contact-form.js',
].sort();
async function assetInventory(dir, prefix = '') {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const key = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await assetInventory(join(dir, entry.name), key + '/'));
    else if (entry.isFile()) files.push(key);
    else throw Error('Candidate contains non-regular asset: ' + key);
  }
  return files.sort();
}

export async function validateProductionCandidate(dir) {
  if (!isDeepStrictEqual(await assetInventory(dir), CANDIDATE_FILES))
    throw Error('Unexpected candidate asset inventory');
  await validateNonIndexable(dir, PRODUCTION_ORIGIN);
  const home = await readFile(join(dir, 'index.html'), 'utf8');
  if (!home.includes('property="og:url" content="' + PRODUCTION_ORIGIN + '/"')) throw Error('Wrong candidate OG URL');
  if (!home.includes('סביבת בדיקה')) throw Error('Candidate missing staging notice');
  return validateStaticQuality(dir);
}
