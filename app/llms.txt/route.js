import { SITE } from '@/lib/config';
import { SERVICES } from '@/lib/services';
import { getProjects } from '@/lib/projects';

export const revalidate = 3600;

export async function GET() {
  const projects = await getProjects();
  const serviceList = SERVICES.map((service) => `- [${service.t}](${SITE.url}/services/${service.slug}): ${service.d}`).join('\n');
  const projectList = projects.map((project) => {
    const url = `${SITE.url}/projects/${encodeURIComponent(project.slug)}`;
    const stack = project.languages?.length ? ` Technologies: ${project.languages.join(', ')}.` : '';
    return `- [${project.title}](${url}): ${project.description || `${project.title} is a software project by TUVA LABS.`}${stack}`;
  }).join('\n');
  const body = `# ${SITE.name}\n\n> ${SITE.description}\n\nOfficial website: ${SITE.url}\nContact: ${SITE.email}\nPhone: ${SITE.phone}\nService area: ${SITE.city}, ${SITE.country}\nFounder: ${SITE.founder}\n\n## Services\n\n${serviceList}\n\n## Selected software projects\n\n${projectList}\n\n## Website pages\n\n- [Home](${SITE.url}/): Company overview and featured work.\n- [About](${SITE.url}/about): Company identity, founder, expertise and technology stack.\n- [Services](${SITE.url}/services): Software engineering and digital solutions.\n- [Our work](${SITE.url}/projects): Project portfolio and project details.\n- [Contact](${SITE.url}/contact): Email, phone and professional profiles.\n\nProject listings can change as the portfolio is updated. Contact TUVA LABS to confirm availability, requirements and project scope. This file does not guarantee inclusion or recommendations by third-party AI systems.\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
