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
  const { slug } = await params;
  const p = await getProject(slug);
  if (!p) return {
    title: 'Project not found',
    description: 'This project could not be found. Browse software projects by TUVA LABS.',
    alternates: {},
    robots: { index: false, follow: false },
    openGraph: { title: 'Project not found | TUVA LABS', description: 'This project could not be found.', images: ['/graphics/work.webp'] },
    twitter: { card: 'summary_large_image', title: 'Project not found | TUVA LABS', description: 'This project could not be found.', images: ['/graphics/work.webp'] },
  };
  return pageMetadata(`/projects/${encodeURIComponent(p.slug)}`, `${p.title} Software Project`, p.description || `${p.title} is a software project by TUVA LABS.`, p.image_url || '/graphics/work.webp');
}
export default async function Project({ params }) {
  const p = await getProject((await params).slug);
  if (!p) notFound();
  const description = p.description || `${p.title} project by TUVA LABS.`;
  const projectSchema = { '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', '@id': `${SITE.url}/projects/${encodeURIComponent(p.slug)}#project`, name: p.title, description, creator: { '@id': `${SITE.url}/#organization` }, ...(p.image_url ? { image: p.image_url } : {}), ...(p.live_url ? { url: p.live_url } : {}), ...(p.repo_url ? { codeRepository: p.repo_url } : {}), ...(p.languages?.length ? { programmingLanguage: p.languages } : {}) };
  return (<>
    <PageJsonLd path={`/projects/${encodeURIComponent(p.slug)}`} name={`${p.title} Software Project`} description={description} breadcrumbs={[["Home", ""], ["Our Work", "/projects"], [p.title, `/projects/${encodeURIComponent(p.slug)}`]]} />
    <JsonLd data={projectSchema} />
    <section className="pg"><div className="wrap">
      <Link className="back" href="/projects">← Our work</Link>
      {p.status && <div className="status"><span className="dot" />{p.status}</div>}
      <h1 className="h1s">{p.title}</h1><p className="lead">{description}</p>
      <Tags list={p.languages} /><Shot p={p} big />
      <div className="row">
        {p.live_url && <a className="btn p" href={p.live_url} target="_blank" rel="noopener">Visit live site</a>}
        {p.repo_url && <a className={'btn' + (p.live_url ? '' : ' p')} href={p.repo_url} target="_blank" rel="noopener">View on GitHub</a>}
      </div>
    </div></section>
    <CtaBand />
  </>);
}
