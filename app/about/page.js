import { SITE } from '@/lib/config';
import { Banner, CtaBand } from '@/components/Sections';
import { Tags } from '@/components/ProjectCard';
import PageJsonLd from '@/components/PageJsonLd';
import JsonLd from '@/components/JsonLd';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('/about', 'About the Company', 'TUVA LABS is a registered Kenyan business name operated by Humphrey Tuva Ngalla in Nairobi. Learn about its software engineering services, approach and technology stack.', '/graphics/about.webp');
const AREAS = ['Custom full-stack web applications, from frontend interfaces to backend systems', 'Fintech software and M-Pesa payment integrations', 'Student management and booking platforms', 'Inventory and point-of-sale software', 'Android mobile applications', 'REST API development and backend systems'];
export default function About() {
  return (<>
    <PageJsonLd path="/about" name="About TUVA LABS" description="Learn about TUVA LABS, a Nairobi software engineering and digital solutions company founded by Humphrey Tuva Ngalla, its approach, expertise and technology stack." breadcrumbs={[["Home", ""], ["About", "/about"]]} />
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Person', '@id': 'https://tuvalabs.co.ke/about#humphrey-tuvalabs', name: 'Humphrey Tuva Ngalla', jobTitle: 'Software Engineer', url: 'https://tuvalabs.co.ke/about', worksFor: { '@id': 'https://tuvalabs.co.ke/#organization' }, sameAs: ['https://github.com/HumphreyTuva', 'https://linkedin.com/in/humphrey-tuva'] }} />
    <Banner d="/graphics/about.svg" m="/graphics/about-m.svg" eyebrow="About us" title="Humphrey Tuva Ngalla" text="Full-stack software engineer and founder of Tuva Labs, based in Nairobi, Kenya." />
    <section><div className="wrap two">
      <div className="glass"><h2 className="h2">What we do</h2>
        <p className="sub">TUVA LABS is the registered business name under which software engineer Humphrey Tuva Ngalla carries on business in Kenya. Based in Nairobi, we provide software engineering and digital solutions, including custom software across frontend and backend systems, from architecture through deployment and maintenance.</p>
        <ul className="ticks">{AREAS.map((a) => <li key={a}>{a}</li>)}</ul></div>
      <div className="glass"><h2 className="h2">Tech stack</h2>
        <Tags list={['Python', 'Django', 'Django REST Framework', 'Node.js', 'React', 'JavaScript', 'Tailwind CSS', 'Kotlin', 'Android', 'PostgreSQL', 'MySQL', 'SQLite', 'M-Pesa Daraja', 'Docker', 'Git', 'Linux']} />
        <h2 className="h2" style={{ marginTop: 26 }}>Open to</h2>
        <p className="sub">Full-time and contract software engineering roles, backend and API development, fintech and M-Pesa integration projects, and remote opportunities. Currently exploring system design, cloud deployment and AI-assisted engineering.</p>
        <p className="sub">Personal email: <a href={`mailto:${SITE.personalEmail}`}>{SITE.personalEmail}</a></p></div>
    </div></section>
    <CtaBand />
  </>);
}
