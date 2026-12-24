import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SERVICES } from '@/lib/services';
import { getProjects } from '@/lib/projects';
import { Banner, CtaBand } from '@/components/Sections';
import ProjectCard, { Tags } from '@/components/ProjectCard';
import PageJsonLd from '@/components/PageJsonLd';
import JsonLd from '@/components/JsonLd';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/config';

export const revalidate = 3600;
const find = (slug) => SERVICES.find((s) => s.slug === slug);
const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const STEPS = [
  ['Discover', 'We agree the goals, users and scope.'],
  ['Design', 'We map the flows and screens before building.'],
  ['Build', 'We develop in stages so you can review progress.'],
  ['Launch and support', 'We deploy the system and support it after launch.'],
];

export function generateStaticParams() { return SERVICES.map((s) => ({ slug: s.slug })); }

export async function generateMetadata({ params }) {
  const s = find((await params).slug);
  return s ? pageMetadata(`/services/${s.slug}`, s.h, s.meta, '/graphics/svc.webp') : {};
}

export default async function ServicePage({ params }) {
  const s = find((await params).slug);
  if (!s) notFound();
  const re = s.keywords.length ? new RegExp('\\b(' + s.keywords.map(esc).join('|') + ')\\b', 'i') : null;
  const related = re ? (await getProjects()).filter((p) => re.test(`${p.title} ${p.description} ${(p.languages || []).join(' ')}`)).slice(0, 3) : [];
  const url = `${SITE.url}/services/${s.slug}`;
  const schema = { '@context': 'https://schema.org', '@type': 'Service', '@id': `${url}#service`, name: s.t, serviceType: s.t, description: s.meta, url, provider: { '@id': `${SITE.url}/#organization` }, areaServed: [{ '@type': 'City', name: SITE.city }, { '@type': 'Country', name: SITE.country }] };
  return (<>
    <PageJsonLd path={`/services/${s.slug}`} name={s.h} description={s.meta} breadcrumbs={[['Home', ''], ['Services', '/services'], [s.t, `/services/${s.slug}`]]} />
    <JsonLd data={schema} />
    <Banner d="/graphics/svc.svg" m="/graphics/svc-m.svg" eyebrow="Our services" title={s.h} text={s.d} />
    <section><div className="wrap two">
      <div className="glass"><h2 className="h2">What we build</h2><p className="sub">{s.intro}</p>
        <ul className="ticks">{s.builds.map((b) => <li key={b}>{b}</li>)}</ul></div>
      <div className="glass"><h2 className="h2">How a project works</h2>
        <ul className="ticks">{STEPS.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}</ul>
        {s.stack.length > 0 && <><h2 className="h2" style={{ marginTop: 26 }}>Technology</h2><Tags list={s.stack} /></>}</div>
    </div></section>
    {related.length > 0 && <section><div className="wrap"><div className="eyebrow">Related work</div><h2 className="h2">Projects in this area</h2>
      <div className="pgrid">{related.map((p) => <ProjectCard key={p.slug} p={p} />)}</div></div></section>}
    <section><div className="wrap"><div className="faq"><div className="eyebrow">Common questions</div><h2 className="h2">{s.t} in Kenya</h2>
      {s.faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>
    <section><div className="wrap"><div className="eyebrow">More services</div>
      <div className="row" style={{ marginTop: 14 }}>{SERVICES.filter((o) => o.slug !== s.slug).map((o) => <Link key={o.slug} className="btn" href={`/services/${o.slug}`}>{o.t}</Link>)}</div></div></section>
    <CtaBand />
  </>);
}
