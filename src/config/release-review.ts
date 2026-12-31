// Launch presentation is isolated from default builds. Neither mode deploys anything.
export const releaseReviewOrigin = 'https://zivitlaw.co.il';
export const releaseReviewSiteKey = '0xSyntheticReleaseReviewOnly';
const stagingKey = '0x4AAAAAAHJjrLfUeQoaw0B1';
export function validReleaseSiteKey(key: string | undefined) {
  return !!key && /^0x[\w-]{10,100}$/.test(key) && key !== stagingKey &&
    !/synthetic|dummy|test/i.test(key);
}
export function releasePresentationMode(env: Record<string,string|undefined> = process.env) {
  const review=env.SITE_RELEASE_REVIEW ?? 'false';
  const approved=env.SITE_RELEASE_APPROVED ?? 'false';
  if (![review,approved].every(v=>v==='true'||v==='false') || (review==='true'&&approved==='true'))
    throw Error('Invalid or conflicting release presentation mode');
  if(review==='false'&&approved==='false')return 'preview' as const;
  if(env.SITE_URL!==releaseReviewOrigin || env.SITE_INDEXABLE!=='true' ||
    env.CONTACT_FORM_ENABLED!=='true' || env.CONTACT_ENABLED!=='false' || env.TURNSTILE_SECRET)
    throw Error('Release presentation requires exact origin, explicit SEO and no runtime secret');
  if(review==='true'){
    if(env.TURNSTILE_SITE_KEY!==releaseReviewSiteKey)throw Error('Release review requires synthetic key');
    return 'review' as const;
  }
  if(!validReleaseSiteKey(env.TURNSTILE_SITE_KEY))throw Error('Approved release requires separate public production site key');
  return 'approved' as const;
}
export function releaseReviewConfig(env: Record<string,string|undefined> = process.env) {
  return releasePresentationMode(env)!=='preview';
}
