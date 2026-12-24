import Link from 'next/link';
import { getPersonalProjects } from '@/lib/personal-projects';
import { Shot } from '@/components/ProjectCard';
import { SITE } from '@/lib/config';

export const metadata = {
  metadataBase: new URL('https://humphrey.tuvalabs.co.ke'),
  title: { absolute: 'Projects | Humphrey Tuva' },
  description: 'Selected web, mobile, and backend systems built by Humphrey Tuva Ngalla.',
  alternates: { canonical: '/projects' },
  openGraph: {
    type: 'website',
    title: 'Projects | Humphrey Tuva',
    description: 'Selected web, mobile, and backend systems built by Humphrey Tuva Ngalla.',
    url: 'https://humphrey.tuvalabs.co.ke/projects',
  },
};

export const revalidate = 300;

export default async function HumphreyProjectsPage() {
  const projects = await getPersonalProjects();

  return (
    <div className="personal-home personal-projects-page">
      <section className="pp-hero">
        <div className="pp-hero-glow" aria-hidden="true" />
        <div className="pf-wrap">
          <Link className="pd-back" href="/">
            <span aria-hidden="true">&larr;</span> Home
          </Link>

          <div className="pp-head">
            <div>
              <p className="pf-eyebrow pf-eyebrow-cyan">Selected Archive</p>
              <h1 className="pp-h1">All projects.</h1>
              <p className="pp-lead">
                Web apps, mobile products, backend APIs, and payment systems
                built for clients and independent releases.
              </p>
            </div>

            {projects.length > 0 && (
              <div className="pp-stat" aria-label={`${projects.length} published projects`}>
                <strong>{String(projects.length).padStart(2, '0')}</strong>
                <span>Published builds</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="pp-grid-section">
        <div className="pf-wrap">
          {projects.length ? (
            <div className="pp-grid">
              {projects.map((project, index) => {
                const languages = project.languages || [];
                const visibleTags = languages.slice(0, 3);
                const extraCount = languages.length - visibleTags.length;

                return (
                  <Link
                    key={project.slug}
                    href={`/projects/${encodeURIComponent(project.slug)}`}
                    className="pp-card"
                  >
                    <div className="pp-card-media">
                      <Shot p={project} />
                      <span className="pp-card-idx" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="pp-card-body">
                      <h2>{project.title}</h2>
                      {project.description && <p>{project.description}</p>}

                      {visibleTags.length > 0 && (
                        <div className="pp-card-tags">
                          {visibleTags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                          {extraCount > 0 && (
                            <span className="pp-tag-more">+{extraCount}</span>
                          )}
                        </div>
                      )}

                      <div className="pp-card-foot">
                        <span>View project</span>
                        <span className="pp-card-arrow" aria-hidden="true">↗</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="pp-empty">
              <p className="pf-eyebrow">Archive</p>
              <h2>No projects published yet.</h2>
              <p>Case studies are being prepared—check back soon or reach out directly.</p>
              <a className="pf-btn pf-btn-primary" href={`mailto:${SITE.personalEmail}`}>
                Email me <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="pp-cta-band">
        <div className="pf-wrap">
          <div className="pf-contact-card">
            <div>
              <p className="pf-eyebrow pf-eyebrow-cyan">Next build</p>
              <h2 className="pf-h2">Have a system to ship?</h2>
              <p className="pf-body">
                Available for select web, mobile, and payment integration projects (M-Pesa &amp; Paystack).
              </p>
            </div>
            <div className="pf-contact-actions">
              <a className="pf-btn pf-btn-primary" href={`mailto:${SITE.personalEmail}`}>
                Get in touch <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
