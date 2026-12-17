import { getPersonalProjects } from '@/lib/personal-projects';
import { SITE } from '@/lib/config';

export const metadata = {
  metadataBase: new URL('https://humphrey.tuvalabs.co.ke'),
  title: { absolute: 'Humphrey Tuva | Software Engineer' },
  description: 'Humphrey Tuva Ngalla is a software engineer in Nairobi, Kenya, building web platforms, mobile apps, APIs and business systems.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website', title: 'Humphrey Tuva | Software Engineer',
    description: 'Software engineer in Nairobi building useful digital products for businesses and communities.',
    url: 'https://humphrey.tuvalabs.co.ke/', images: ['/humphrey/humphrey-tuya.jpeg'],
  },
  twitter: { card: 'summary_large_image', title: 'Humphrey Tuva | Software Engineer', images: ['/humphrey/humphrey-tuya.jpeg'] },
};

export const revalidate = 300;

const EXPERIENCE = [
  { period: '2022 — Present', title: 'Founder & Full-Stack Software Engineer', org: '8Tech Solutions', text: 'Building and operating software products for businesses and organisations in Kenya, from architecture and development through deployment and ongoing support.' },
  { period: '2025 — Present', title: 'Product Contributor & Full-Stack Developer', org: 'Imarika Foundation', text: 'Working with programme staff and field teams to turn operational needs into useful features for a platform serving the community.' },
  { period: 'Education', title: 'BSc Mathematics & Computer Science', org: 'Kenyatta University', text: 'Studied algorithms, databases, software engineering, operating systems and computer networks.' },
];

const STACK = ['React', 'Next.js', 'JavaScript', 'Python', 'Django', 'Django REST Framework', 'Kotlin', 'Android', 'PostgreSQL', 'MySQL', 'SQLite', 'M-Pesa Daraja', 'Git', 'Docker', 'Linux'];
const FOCUS = [
  ['Web platforms', 'Responsive websites, web applications and internal tools built around real workflows.'],
  ['APIs & backend systems', 'Secure APIs, data models and integrations that connect products and services.'],
  ['Mobile applications', 'Android applications and mobile experiences connected to reliable backend systems.'],
  ['Payments & automation', 'M-Pesa checkout and software that reduces repetitive work for teams.'],
];

export default async function HumphreyPortfolio() {
  const projects = await getPersonalProjects();

  return <div className="personal-home">
    <section className="personal-hero" id="home">
      <div className="wrap personal-hero-grid">
        <div className="personal-hero-copy">
          <div className="eyebrow">Software Engineer - Nairobi, Kenya</div>
          <h1>Building software that <span className="hl">works in the real world.</span></h1>
          <p className="lead">I&apos;m Humphrey, a full-stack software engineer focused on practical web, mobile and backend systems for businesses and communities.</p>
          <div className="personal-tags">{['React', 'Django', 'Python', 'Kotlin', 'REST APIs'].map((tag) => <span key={tag}>{tag}</span>)}</div>
          <div className="row personal-actions"><a className="btn p" href="#projects">Explore my work <span aria-hidden="true">&rarr;</span></a><a className="btn o" href="/humphrey/humphrey-tuva-cv.pdf" download>Download CV <span aria-hidden="true">&darr;</span></a></div>
        </div>
        <div className="personal-terminal" aria-label="Featured projects terminal">
          <div className="personal-terminal-titlebar"><i /><i /><i /><span>Terminal</span></div>
          <div className="personal-terminal-body">
            <div className="personal-terminal-line"><b>$</b><strong>whoami</strong></div>
            <div className="personal-terminal-out">Humphrey Tuva Ngalla</div>
            <div className="personal-terminal-out">Software Engineer</div>
            <div className="personal-terminal-line personal-terminal-command"><b>$</b><strong>projects --featured</strong></div>
            {projects.length ? projects.map((project) => <div className="personal-terminal-project" key={project.slug}><b aria-hidden="true">✓</b><span>{project.title}</span><small>[portfolio]</small></div>) : <div className="personal-terminal-out">No projects published yet.</div>}
            <div className="personal-terminal-line personal-terminal-command"><b>$</b><strong>mission</strong></div>
            <div className="personal-terminal-out">Building useful software for real-world needs.</div>
            <div className="personal-terminal-line personal-terminal-cursor"><b>$</b><i /></div>
          </div>
        </div>
      </div>
    </section>

    <section className="personal-proof" aria-label="Experience highlights"><div className="wrap personal-proof-grid">
      {[['4+', 'Years building software'], ['5+', 'Systems shipped'], ['Kenya', 'Based in Nairobi'], ['Full stack', 'Web, mobile & backend']].map(([value, label]) => <div className="personal-proof-item" key={label}><strong>{value}</strong><span>{label}</span></div>)}
    </div></section>

    <section className="personal-section" id="projects"><div className="wrap">
      <div className="personal-section-heading"><div><div className="eyebrow">My projects</div><h2 className="h2">Projects with a purpose.</h2><p className="sub">Independent products and platforms I&apos;ve built.</p></div></div>
      {projects.length ? <div className="personal-project-grid">{projects.map((project) => <a className="personal-project" href={project.live_url || project.repo_url} target="_blank" rel="noreferrer" key={project.slug}>
        <div className="personal-project-image">{project.image_url ? <img src={project.image_url} alt={`${project.title} preview`} loading="lazy" decoding="async" /> : <span>{project.title}</span>}</div>
        <div className="personal-project-body"><h3>{project.title}</h3><p>{project.description}</p><div className="personal-project-tags">{(project.languages || []).slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div><strong>{project.live_url ? 'View live project' : 'View source code'} <span aria-hidden="true">&nearr;</span></strong></div>
      </a>)}</div> : <p className="sub personal-project-empty">No projects published yet. Check back soon.</p>}
    </div></section>

    <section className="personal-section personal-about" id="about"><div className="wrap personal-about-grid">
      <div><div className="eyebrow">A little about me</div><h2 className="h2">Thoughtful engineering, from idea to impact.</h2><p className="sub">I’m a Kenyan software engineer and founder who enjoys solving practical problems with technology. My work spans product planning, frontend and backend development, deployment and the long-term improvements that make software useful day after day.</p><p className="sub">I care about clear communication, reliable systems and building with the people who will use the product.</p><a className="more" href={`mailto:${SITE.personalEmail}`}>Get in touch <span aria-hidden="true">→</span></a></div>
      <div className="personal-stack-card"><div className="eyebrow">Tools I work with</div><h3>Technology stack</h3><div className="personal-stack">{STACK.map((item) => <span key={item}>{item}</span>)}</div></div>
    </div></section>

    <section className="personal-section" id="services"><div className="wrap"><div className="eyebrow">What I do</div><h2 className="h2">From product idea to dependable software.</h2><div className="personal-focus-grid">{FOCUS.map(([title, text], index) => <article className="personal-focus" key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>

    <section className="personal-section personal-experience" id="experience"><div className="wrap personal-experience-grid"><div><div className="eyebrow">Experience & education</div><h2 className="h2">Learning by building.</h2><p className="sub">A few milestones from my journey in software and product development.</p></div><div className="personal-timeline">{EXPERIENCE.map((item) => <article className="personal-timeline-item" key={item.org}><span>{item.period}</span><h3>{item.title}</h3><strong>{item.org}</strong><p>{item.text}</p></article>)}</div></div></section>

    <section className="personal-contact" id="contact"><div className="wrap personal-contact-card"><div><div className="eyebrow lt">Have something in mind?</div><h2>Let’s build something useful.</h2><p>Open to thoughtful collaborations, software projects and engineering opportunities.</p></div><div className="personal-contact-actions"><a className="btn p" href={`mailto:${SITE.personalEmail}`}>Email me <span aria-hidden="true">↗</span></a><div><a href={SITE.linkedin} target="_blank" rel="noreferrer">LinkedIn</a><a href={SITE.github} target="_blank" rel="noreferrer">GitHub</a></div></div></div></section>

    <footer className="personal-footer"><div className="wrap"><a href="#home" className="personal-footer-name">Humphrey Tuva</a><span>Software engineer · Nairobi, Kenya</span><small>© {new Date().getFullYear()} Humphrey Tuva Ngalla</small></div></footer>
  </div>;
}
