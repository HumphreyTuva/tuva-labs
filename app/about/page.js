import { SITE } from '@/lib/config';
import { Banner, CtaBand } from '@/components/Sections';
import { Tags } from '@/components/ProjectCard';
export const metadata = { title: 'About · Tuva Labs' };
const AREAS = ['Enterprise web applications and management systems', 'Fintech solutions and M-Pesa payment integrations', 'Student management and booking platforms', 'Inventory and POS systems', 'Android mobile applications', 'REST APIs and scalable backend systems'];
export default function About() {
  return (<>
    <Banner d="/graphics/about.svg" m="/graphics/about-m.svg" eyebrow="About us" title="Humphrey Tuva Ngalla" text="Full-stack software engineer and founder of Tuva Labs, based in Nairobi, Kenya." />
    <section><div className="wrap two">
      <div className="glass"><h2 className="h2">What we do</h2>
        <p className="sub">We design and build full-stack software that helps organisations streamline operations, automate workflows and serve real users, from architecture through deployment and maintenance.</p>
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
