import Link from 'next/link';
import Image from 'next/image';
import { getPersonalProjects } from '@/lib/personal-projects';
import { SITE } from '@/lib/config';
import WorkCarousel from '@/components/WorkCarousel';

// Middleware maps the portfolio subdomain /projects route to this page.
const PROJECTS_BASE = '/projects';

export const metadata = {
  metadataBase: new URL('https://humphrey.tuvalabs.co.ke'),
  title: { absolute: 'Humphrey Tuva | Software Engineer' },
  description:
    'Humphrey Tuva Ngalla is a Nairobi-based full-stack software engineer and founder of TUVA LABS, building web, mobile, and payment systems.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    title: 'Humphrey Tuva | Software Engineer',
    description:
      'Full-stack software engineer and founder of TUVA LABS, building web, mobile, and backend products in Nairobi, Kenya.',
    url: 'https://humphrey.tuvalabs.co.ke/',
    images: ['/humphrey/humphrey-tuva.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Humphrey Tuva | Software Engineer',
    description:
      'Full-stack software engineer and founder of TUVA LABS in Nairobi, Kenya.',
    images: ['/humphrey/humphrey-tuva.jpeg'],
  },
};

export const revalidate = 300;

const STACK_GROUPS = [
  {
    label: 'Frontend & Mobile',
    items: [
      'React', 'Next.js', 'Vite', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Framer Motion',
      'Kotlin', 'Android', 'MVVM', 'Coroutines & Flow', 'WorkManager', 'Room', 'Dart', 'Flutter',
    ],
  },
  {
    label: 'Backend & Data',
    items: [
      'Python', 'Django', 'Django REST Framework', 'Channels', 'Node.js', 'NestJS', 'Prisma',
      'REST APIs', 'JWT', 'PostgreSQL', 'MySQL', 'SQLite', 'Redis', 'Supabase', 'Firebase', 'SQL',
    ],
  },
  {
    label: 'Payments & Integrations',
    items: ['M-Pesa Daraja', 'STK Push', 'C2B', 'Paystack', 'Card payments', 'Callback handling', 'SMS processing', 'Cloudflare R2 / S3'],
  },
  {
    label: 'Infrastructure & Delivery',
    items: ['Docker', 'Linux', 'Git', 'GitHub', 'DNS & Hosting', 'Cloud deployment'],
  },
];

const CAPABILITIES = [
  {
    index: '01',
    title: 'Product engineering',
    text: 'Web applications, mobile apps, and internal business tools scoped cleanly from architecture to release.',
  },
  {
    index: '02',
    title: 'Backend & APIs',
    text: 'Relational schema design, REST APIs, real-time WebSockets, JWT auth, admin consoles, and dependable third-party integrations.',
  },
  {
    index: '03',
    title: 'Payments & messaging',
    text: 'Production Safaricom M-Pesa Daraja flows (STK Push, C2B validation, idempotent callbacks), Paystack card payments, and SMS hooks.',
  },
  {
    index: '04',
    title: 'Production delivery',
    text: 'Containerized deployments, DNS and SSL setup, troubleshooting live regressions, and ongoing maintenance.',
  },
];

const EXPERIENCE = [
  {
    period: '2023 — Present',
    title: 'Founder & Full-Stack Software Engineer',
    org: 'TUVA LABS · Nairobi, Kenya',
    text: 'Lead client and independent builds from technical scoping and architecture through web/mobile implementation, M-Pesa Daraja and Paystack card payment integrations, deployment, and post-launch support.',
  },
  {
    period: 'June 2025 — Present',
    title: 'Full-Stack Web Developer',
    org: 'Imarika Foundation · Nairobi, Kenya',
    text: 'Maintain and extend the organisation’s React and Django platform, resolve frontend/backend API issues, and ship responsive leadership dashboards for clearer reporting.',
  },
  {
    period: 'Education',
    title: 'BSc Mathematics & Computer Science',
    org: 'Kenyatta University · Nairobi',
    text: 'Bachelor of Science in Mathematics and Computer Science.',
  },
  {
    period: 'Leadership',
    title: 'Class Representative, Asset Manager & ICC Treasurer',
    org: 'Kenyatta University · KUCU Main Campus',
    text: 'Represented 200+ students as Overall Class Representative. Within KUCU (~3,000 members), served as Asset Manager—overseeing the asset register, maintenance, and hardware/software upgrades—and ICC Treasurer across IT & Research, Media, Publicity, Editorial, and Library.',
  },
];

export default async function HumphreyPortfolio() {
  const projects = await getPersonalProjects();
  const featured = projects.slice(0, 3);
  const carouselProjects = projects.slice(0, 6);
  const liveCount = projects.filter((project) => Boolean(project.live_url)).length;
  const projectMetric = liveCount > 0
    ? [`${liveCount} live`, `${projects.length} synced projects`]
    : [`${projects.length}`, 'Synced projects'];
  const metrics = [
    ['3+ yrs', 'Building production software'],
    ...(projects.length ? [projectMetric] : [['End-to-end', 'Web, mobile & API delivery']]),
    ['Payments', 'M-Pesa Daraja & Paystack cards'],
    ['UTC+3', 'Nairobi · Remote-ready'],
  ];

  return (
    <div className="personal-home pf-page">

        <section className="pf-hero" id="home">
          <div className="pf-hero-glow" aria-hidden="true" />
          <div className="pf-wrap pf-hero-grid">
            <div className="pf-hero-copy">
              <div className="pf-status">
                <span className="pf-dot" aria-hidden="true" />
                <span>Full-time, part-time &amp; contract · Nairobi, Kenya</span>
              </div>

              <h1 className="pf-h1">
                Software built for <span>production.</span>
              </h1>

              <p className="pf-lead">
                I&apos;m Humphrey Tuva—founder of TUVA LABS. I design, build, and
                ship web apps, mobile products, and M-Pesa &amp; Paystack payment systems
                across
                Next.js, Django, NestJS, and Kotlin.
              </p>

              <div className="pf-actions">
                <a className="pf-btn pf-btn-primary" href="#projects">
                  View selected work <span aria-hidden="true">&rarr;</span>
                </a>
                <a
                  className="pf-btn pf-btn-ghost"
                  href="/humphrey/humphrey-tuva-cv.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View CV <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <aside className="pf-dossier" aria-label="Engineer profile and featured systems">
              <div className="pf-dossier-head">
                <Image
                  src="/humphrey/humphrey-tuva.jpeg"
                  alt="Humphrey Tuva Ngalla"
                  width={56}
                  height={56}
                  sizes="56px"
                  className="pf-avatar"
                />
                <div>
                  <div className="pf-dossier-name">Humphrey Tuva Ngalla</div>
                  <div className="pf-dossier-role">Full-Stack Engineer · TUVA LABS</div>
                </div>
              </div>

              <div className="pf-dossier-label">
                <span>Featured systems</span>
                <span className="pf-dossier-count">{String(featured.length).padStart(2, '0')}</span>
              </div>

              <div className="pf-dossier-list">
                {featured.length ? (
                  featured.map((project, index) => (
                    <Link
                      key={project.slug}
                      href={`${PROJECTS_BASE}/${encodeURIComponent(project.slug)}`}
                      className="pf-dossier-item"
                    >
                      <span className="pf-dossier-idx">0{index + 1}</span>
                      <span className="pf-dossier-title">{project.title}</span>
                      <span className="pf-dossier-arrow" aria-hidden="true">↗</span>
                    </Link>
                  ))
                ) : (
                  <p className="pf-muted pf-empty-inline">
                    Case studies are being updated.
                  </p>
                )}
              </div>

              <div className="pf-dossier-foot">
                <span>Next.js · Django · Kotlin · Daraja</span>
                <div className="pf-dossier-social">
                  <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                    GitHub
                  </a>
                  <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">
                    LinkedIn
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="pf-metrics" aria-label="Key highlights">
          <div className="pf-wrap pf-metrics-grid">
            {metrics.map(([value, label]) => (
              <div className="pf-metric" key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="pf-section" id="projects">
          <div className="pf-wrap">
            <div className="pf-section-head">
              <div>
                <p className="pf-eyebrow">Selected Work</p>
                <h2 className="pf-h2">Recent builds &amp; systems.</h2>
              </div>
              <Link className="pf-link-inline" href={PROJECTS_BASE}>
                View all projects <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>

            <div className="pf-carousel-slot">
              {carouselProjects.length ? (
                <WorkCarousel projects={carouselProjects} hrefBase={PROJECTS_BASE} />
              ) : (
                <p className="pf-muted">No projects published yet. Check back soon.</p>
              )}
            </div>
          </div>
        </section>

        <section className="pf-section" id="capabilities">
          <div className="pf-wrap">
            <div className="pf-section-head pf-section-head-stack">
              <p className="pf-eyebrow">What I do</p>
              <h2 className="pf-h2">End-to-end engineering, minus the handoffs.</h2>
            </div>

            <div className="pf-bento-grid">
              {CAPABILITIES.map((item) => (
                <article className="pf-bento-card" key={item.index}>
                  <span className="pf-bento-index">{item.index}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="pf-section" id="about">
          <div className="pf-wrap pf-about-grid">
            <div className="pf-about-copy">
              <p className="pf-eyebrow">About &amp; Stack</p>
              <h2 className="pf-h2">Scoped carefully. Shipped cleanly.</h2>
              <p className="pf-body">
                I work across both client deliveries and independent products—owning
                requirements, database design, backend APIs, UI implementation,
                deployments, and ongoing fixes once real users hit production.
              </p>
              <p className="pf-body">
                My strength sits at the seam between clean interfaces and reliable
                backend systems, especially around African payment rails and mobile
                workflows.
              </p>
              <a className="pf-link-inline" href={`mailto:${SITE.personalEmail}`}>
                Start a conversation <span aria-hidden="true">&rarr;</span>
              </a>
            </div>

            <div className="pf-stack-panel">
              {STACK_GROUPS.map((group) => (
                <div className="pf-stack-group" key={group.label}>
                  <h3>{group.label}</h3>
                  <div className="pf-stack-items">
                    {group.items.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="pf-section" id="experience">
          <div className="pf-wrap">
            <div className="pf-section-head pf-section-head-stack">
              <p className="pf-eyebrow">Experience, Education &amp; Leadership</p>
              <h2 className="pf-h2">Background.</h2>
            </div>

            <div className="pf-timeline">
              {EXPERIENCE.map((item) => (
                <article className="pf-timeline-row" key={`${item.org}-${item.period}`}>
                  <div className="pf-timeline-period">{item.period}</div>
                  <div className="pf-timeline-main">
                    <h3>{item.title}</h3>
                    <p className="pf-timeline-org">{item.org}</p>
                    <p className="pf-body">{item.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="pf-section pf-contact-section" id="contact">
          <div className="pf-wrap">
            <div className="pf-contact-card">
              <div>
                <p className="pf-eyebrow pf-eyebrow-cyan">Have something in mind?</p>
                <h2 className="pf-h2">Let&apos;s build something dependable.</h2>
                <p className="pf-body">
                  Open to full-time, part-time, and contract software engineering roles.
                </p>
                <p className="pf-muted pf-contact-client-note">
                  For client project builds, visit{' '}
                  <a href="https://tuvalabs.co.ke" target="_blank" rel="noopener noreferrer">
                    TUVA LABS <span aria-hidden="true">↗</span>
                  </a>
                  .
                </p>
              </div>
              <div className="pf-contact-actions">
                <a
                  className="pf-btn pf-btn-primary"
                  href={`mailto:${SITE.personalEmail}`}
                >
                  Email me <span aria-hidden="true">↗</span>
                </a>
                <div className="pf-contact-links">
                  <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">
                    LinkedIn
                  </a>
                  <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                    GitHub
                  </a>
                  <a href="/humphrey/humphrey-tuva-cv.pdf" download="Humphrey-Tuva-Software-Engineer-CV.pdf">
                    Download CV
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      <footer className="pf-footer">
        <div className="pf-wrap pf-footer-inner">
          <a href="#home" className="pf-footer-name">Humphrey Tuva</a>
          <span>Software engineer · Nairobi, Kenya</span>
          <small>&copy; {new Date().getFullYear()} Humphrey Tuva Ngalla</small>
        </div>
      </footer>
    </div>
  );
}
