import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject } from '@/lib/projects';
import { Shot, Tags } from '@/components/ProjectCard';
export const revalidate = 300;
export async function generateMetadata({ params }) {
  const p = await getProject((await params).slug);
  return { title: p ? `${p.title} · Humphrey Tuva Ngalla` : 'Project', description: p?.description };
}
export default async function Project({ params }) {
  const p = await getProject((await params).slug);
  if (!p) notFound();
  return (<div className="wrap page">
    <Link className="back" href="/projects">← Projects</Link>
    {p.status && <div className="status"><span className="dot" />{p.status}</div>}
    <h2>{p.title}</h2><p className="lead" style={{ margin: '0 0 16px' }}>{p.description}</p>
    <Tags list={p.languages} /><Shot p={p} big />
    <div className="row">
      {p.live_url && <a className="btn p" href={p.live_url} target="_blank" rel="noopener">Visit live site</a>}
      <a className={'btn' + (p.live_url ? '' : ' p')} href={p.repo_url} target="_blank" rel="noopener">View on GitHub</a>
    </div>
  </div>);
}
