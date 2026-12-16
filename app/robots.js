import { SITE } from '@/lib/config';
import { headers } from 'next/headers';

export default async function robots() {
  const host = (await headers()).get('host')?.split(':')[0].toLowerCase();
  const personal = host === 'humphrey.tuvalabs.co.ke';
  return {
    rules: [
      { userAgent: 'OAI-SearchBot', allow: '/', disallow: ['/api/'] },
      { userAgent: '*', allow: '/', disallow: ['/api/'] },
    ],
    sitemap: `${personal ? 'https://humphrey.tuvalabs.co.ke' : SITE.url}/sitemap.xml`,
  };
}
