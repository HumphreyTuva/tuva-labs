import { SITE } from '@/lib/config';
import { getProjects } from '@/lib/projects';
import { SERVICES } from '@/lib/services';

export const revalidate = 3600;

export default async function sitemap() {
  const pages = ['', '/about', '/services', '/projects', '/contact'];
  const projects = await getProjects();
  return [
    ...pages.map((path) => ({ url: `${SITE.url}${path}`, changeFrequency: path === '' ? 'weekly' : 'monthly', priority: path === '' ? 1 : 0.7 })),
    ...SERVICES.map((service) => ({ url: `${SITE.url}/services/${service.slug}`, changeFrequency: 'monthly', priority: 0.7 })),
    ...projects.map((project) => ({ url: `${SITE.url}/projects/${encodeURIComponent(project.slug)}`, changeFrequency: 'monthly', priority: 0.6 })),
  ];
}
