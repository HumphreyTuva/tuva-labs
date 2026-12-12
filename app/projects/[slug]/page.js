import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject } from '@/lib/projects';
import { Shot, Tags } from '@/components/ProjectCard';
import { CtaBand } from '@/components/Sections';
import PageJsonLd from '@/components/PageJsonLd';
import JsonLd from '@/components/JsonLd';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/config';
export const revalidate = 300;
export async function generateMetadata({ params }) {
  const p = await getProject((await params).slug);
  if (!p) return pageMetadata('/projects', 'Project not found', 'The requested project could not be found. Browse the TUVA LABS software project portfolio.');
  return pageMetadata(`/projects/${encodeURIComponent(p.slug)}`, `${p.title} Software Project`, p.description);
}
export default async function Project({ params }) {
  const p = await getProject((await params).slug);
  if (!p) notFound();
  const description = p.description || `${p.title} project by TUVA LABS.`;
  const projectSchema = { '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', '@id': `${SITE.url}/projects/${encodeURIComponent(p.slug)}#project`, name: p.title, description, creator: { '@id': `${SITE.url}/#organization` }, ...(p.live_url ? { url: p.live_url } : {}), ...(p.repo_url ? { codeRepository: p.repo_url } : {}), ...(p.languages?.length ? { programmingLanguage: p.languages } : {}) };
  return (<>
    <PageJsonLd path={`/projects/${encodeURIComponent(p.slug)}`} name={`${p.title} Software Project`} description={description} breadcrumbs={[["Home", ""], ["Our Work", "/projects"], [p.title, `/projects/${encodeURIComponent(p.slug)}`]]} />
    <JsonLd data={projectSchema} />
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
