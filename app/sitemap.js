import { SITE } from '@/lib/config';
import { getProjects } from '@/lib/projects';
import { SERVICES } from '@/lib/services';
import { headers } from 'next/headers';

export const revalidate = 3600;

export default async function sitemap() {
  const host = (await headers()).get('host')?.split(':')[0].toLowerCase();
  if (host === 'humphrey.tuvalabs.co.ke') {
    return [{ url: 'https://humphrey.tuvalabs.co.ke/', changeFrequency: 'monthly', priority: 1 }];
  }
  const pages = ['', '/about', '/services', '/projects', '/contact'];
  const projects = await getProjects();
  return [
    ...pages.map((path) => ({ url: `${SITE.url}${path}`, changeFrequency: path === '' ? 'weekly' : 'monthly', priority: path === '' ? 1 : 0.7 })),
    ...SERVICES.map((service) => ({ url: `${SITE.url}/services/${service.slug}`, changeFrequency: 'monthly', priority: 0.7 })),
    ...projects.map((project) => ({ url: `${SITE.url}/projects/${encodeURIComponent(project.slug)}`, changeFrequency: 'monthly', priority: 0.6 })),
  ];
}
