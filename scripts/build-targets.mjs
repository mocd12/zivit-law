// Central output selection for ordinary Astro builds. An unknown/custom
// non-indexable origin must never write to the staging deployment directory.
export const STAGING_ORIGIN = 'https://zivit-law.zivit-law.workers.dev';
export const PRODUCTION_ORIGIN = 'https://zivitlaw.co.il';
export function buildOutput(seo, intake, releaseMode = 'preview') {
  if (releaseMode === 'review') return './.wrangler/release-review/assets';
  if (releaseMode === 'approved') return './.wrangler/release-approved/assets';
  if (intake.enabled) return './dist-contact';
  if (seo.indexable) return './dist-production';
  if (!seo.origin || seo.origin === STAGING_ORIGIN) return './dist';
  return './dist-production-candidate';
}
