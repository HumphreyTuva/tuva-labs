import { SITE } from '@/lib/config';
import { Banner, CtaBand } from '@/components/Sections';
import { Tags } from '@/components/ProjectCard';
import PageJsonLd from '@/components/PageJsonLd';
import JsonLd from '@/components/JsonLd';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('/about', 'About TUVA LABS', 'Learn about TUVA LABS, a Nairobi software engineering business delivering websites, applications, custom software and digital solutions for organisations.', '/graphics/about.webp');
const AREAS = ['Custom full-stack web applications, from frontend interfaces to backend systems', 'Fintech software and M-Pesa payment integrations', 'Student management and booking platforms', 'Inventory and point-of-sale software', 'Android mobile applications', 'REST API development and backend systems'];
export default function About() {
  return (<>
    <PageJsonLd path="/about" name="About TUVA LABS" description="Learn about TUVA LABS, its software engineering services, delivery approach, expertise and founder." breadcrumbs={[["Home", ""], ["About", "/about"]]} />
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Person', '@id': 'https://tuvalabs.co.ke/about#humphrey-tuvalabs', name: 'Humphrey Tuva Ngalla', jobTitle: 'Software Engineer', url: 'https://tuvalabs.co.ke/about', worksFor: { '@id': 'https://tuvalabs.co.ke/#organization' }, sameAs: ['https://github.com/HumphreyTuva', 'https://linkedin.com/in/humphrey-tuva'] }} />
    <Banner d="/graphics/about.svg" m="/graphics/about-m.svg" eyebrow="About TUVA LABS" title="Software built around your business." text="TUVA LABS is a Nairobi-based software engineering business helping organisations turn practical needs into dependable digital products." />
    <section><div className="wrap two">
      <div className="glass"><h2 className="h2">What we do</h2>
        <p className="sub">We work with organisations to plan, design, build and maintain software that supports their services and day-to-day operations. Our work spans websites, web and mobile applications, business systems, APIs and integrations, from early requirements through deployment and ongoing support.</p>
        <ul className="ticks">{AREAS.map((a) => <li key={a}>{a}</li>)}</ul></div>
      <div className="glass"><h2 className="h2">Tech stack</h2>
        <Tags list={['Python', 'Django', 'Django REST Framework', 'Node.js', 'React', 'JavaScript', 'Tailwind CSS', 'Kotlin', 'Android', 'PostgreSQL', 'MySQL', 'SQLite', 'M-Pesa Daraja', 'Docker', 'Git', 'Linux']} />
        <h2 className="h2" style={{ marginTop: 26 }}>Our approach</h2>
        <p className="sub">We start by understanding the people, workflows and goals behind a request. Then we shape a practical scope, build in clear steps, and support the product through launch and beyond.</p></div>
    </div></section>
    <section><div className="wrap"><div className="glass"><div className="eyebrow">Leadership</div><h2 className="h2">Founded by Humphrey Tuva Ngalla</h2><p className="sub">TUVA LABS is led by its founder, a Nairobi-based software engineer who works directly with clients to guide technical decisions and deliver custom software.</p><p className="sub">For company and project enquiries, contact <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p></div></div></section>
    <CtaBand />
  </>);
}
