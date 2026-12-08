import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject } from '@/lib/projects';
import { Shot, Tags } from '@/components/ProjectCard';
import { CtaBand } from '@/components/Sections';
export const revalidate = 300;
export async function generateMetadata({ params }) {
  const p = await getProject((await params).slug);
  return { title: p ? `${p.title} · Tuva Labs` : 'Project', description: p?.description };
}
export default async function Project({ params }) {
  const p = await getProject((await params).slug);
  if (!p) notFound();
  return (<>
    <section className="pg"><div className="wrap">
      <Link className="back" href="/projects">← Our work</Link>
      {p.status && <div className="status"><span className="dot" />{p.status}</div>}
      <h1 className="h1s">{p.title}</h1><p className="lead">{p.description}</p>
      <Tags list={p.languages} /><Shot p={p} big />
      <div className="row">
        {p.live_url && <a className="btn p" href={p.live_url} target="_blank" rel="noopener">Visit live site</a>}
        <a className={'btn' + (p.live_url ? '' : ' p')} href={p.repo_url} target="_blank" rel="noopener">View on GitHub</a>
      </div>
    </div></section>
    <CtaBand />
  </>);
}
