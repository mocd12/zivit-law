import { contact } from '../content/site.ts';

// Build-time SEO. Default is always non-indexable; never infer from NODE_ENV.
export const metadata = {
  name: 'זיוית כהן | משרד עורכי דין',
  title: 'עו״ד זיוית כהן | חדלות פירעון, ייצוג חייבים והסדרי חוב',
  description: 'ייעוץ וייצוג משפטי ליחידים בהליכי חדלות פירעון ושיקום כלכלי, הסדרי חוב והוצאה לפועל. 8 שנות עבודה במשרד נאמן. שיחת ייעוץ ראשונית ללא עלות.',
  image: '/brand/social-share.png',
  imageAlt: 'זיוית כהן | משרד עורכי דין',
} as const;

export function seoConfig(env: Record<string, string | undefined> = process.env) {
  const flag = env.SITE_INDEXABLE ?? 'false';
  if (flag !== 'false' && flag !== 'true') throw new Error('SITE_INDEXABLE must be true or false');
  const indexable = flag === 'true';
  const raw = env.SITE_URL;
  let origin: string | undefined;
  if (raw) {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        url.pathname !== '/' || url.search || url.hash ||
        !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(url.hostname)) {
      throw new Error('SITE_URL must be an HTTPS DNS origin without credentials, path, port, query or fragment');
    }
    if (indexable && /(?:^|\.)(workers\.dev|pages\.dev|localhost)$/i.test(url.hostname)) {
      throw new Error('Preview domains cannot be indexable');
    }
    origin = url.origin;
  }
  if (indexable && !origin) throw new Error('SITE_URL is required for an indexable build');
  return { indexable, origin };
}

export function organizationData(origin: string) {
  const officeId = origin + '/#organization';
  const personId = origin + '/#zivit';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': officeId,
        name: metadata.name, url: origin + '/',
        logo: origin + '/brand/logo-light.svg',
        telephone: contact.tel.slice(4), email: contact.email, areaServed: { '@type': 'Country', name: 'Israel' },
        founder: { '@id': personId },
      },
      {
        '@type': 'Person', '@id': personId, name: 'זיוית כהן', jobTitle: 'עורכת דין',
        worksFor: { '@id': officeId },
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'המכללה האקדמית נתניה' },
      },
    ],
  };
}
