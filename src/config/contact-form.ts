import { seoConfig } from './seo.ts';

// Public identifier supplied for the workers.dev staging hostname only.
export const stagingTurnstileSiteKey = '0x4AAAAAAHJjrLfUeQoaw0B1';

export function contactFormConfig(env: Record<string, string | undefined> = process.env) {
  const enabled = env.CONTACT_FORM_ENABLED ?? 'false';
  if (enabled !== 'true' && enabled !== 'false') throw Error('CONTACT_FORM_ENABLED must be true or false');
  if (enabled === 'false') return { enabled: false as const };
  const { origin } = seoConfig(env);
  const siteKey = env.TURNSTILE_SITE_KEY;
  if (!origin || /(?:^|\.)(workers\.dev|pages\.dev|localhost)$/i.test(new URL(origin).hostname)) {
    throw Error('Contact form requires an approved custom HTTPS domain');
  }
  if (!siteKey || !/^0x[\w-]{10,100}$/.test(siteKey) || siteKey === stagingTurnstileSiteKey) {
    throw Error('Contact form requires a separate custom-domain Turnstile site key');
  }
  return { enabled: true as const, siteKey };
}
