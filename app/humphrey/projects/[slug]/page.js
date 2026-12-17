import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject } from '@/lib/projects';
import { Shot, Tags } from '@/components/ProjectCard';

export const revalidate = 300;

export async function generateMetadata({ params }) {
  const project = await getProject((await params).slug);
  if (!project) return { title: 'Project not found | Humphrey Tuva', robots: { index: false, follow: false } };
  return { title: `${project.title} | Humphrey Tuva`, description: project.description || `${project.title} software project by Humphrey Tuva.` };
}

export default async function HumphreyProject({ params }) {
  const project = await getProject((await params).slug);
  if (!project) notFound();
  return <main className="personal-home personal-project-detail"><section className="personal-section"><div className="wrap">
    <Link className="back" href="/projects">← My projects</Link>
    <h1 className="h1s">{project.title}</h1>
    <p className="lead">{project.description}</p>
    <Tags list={project.languages} />
    <Shot p={project} big />
    <div className="row">
      {project.live_url && <a className="btn p" href={project.live_url} target="_blank" rel="noreferrer">Visit live site</a>}
      {project.repo_url && <a className="btn" href={project.repo_url} target="_blank" rel="noreferrer">View source code</a>}
    </div>
  </div></section></main>;
}
