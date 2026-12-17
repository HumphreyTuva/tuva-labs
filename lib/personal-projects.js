import { unstable_cache } from 'next/cache';
import { portfolioRepos, toProject } from './github';

// Humphrey's projects are sourced only from repos tagged personal-portfolio.
const getGithubProjects = unstable_cache(async () => {
  const repos = await portfolioRepos('personal-portfolio');
  const projects = await Promise.all(repos.map(toProject));
  return projects.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
    || new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0));
}, ['humphrey-personal-projects-v1'], { revalidate: 3600 });

export async function getPersonalProjects() {
  try {
    return await getGithubProjects();
  } catch {
    return [];
  }
}
