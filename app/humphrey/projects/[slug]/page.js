import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPersonalProjects } from '@/lib/personal-projects';
import { Shot, Tags } from '@/components/ProjectCard';
import { SITE } from '@/lib/config';

export const revalidate = 300;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const projects = await getPersonalProjects();
  const project = projects.find((item) => item.slug === slug);

  if (!project) {
    return {
      title: { absolute: 'Project not found | Humphrey Tuva' },
      robots: { index: false, follow: false },
    };
  }

  return {
    metadataBase: new URL('https://humphrey.tuvalabs.co.ke'),
    title: { absolute: `${project.title} | Humphrey Tuva` },
    description: project.description || `${project.title} software project by Humphrey Tuva.`,
    alternates: { canonical: `/projects/${encodeURIComponent(project.slug)}` },
    openGraph: {
      type: 'article',
      title: `${project.title} | Humphrey Tuva`,
      description: project.description || `${project.title} software project by Humphrey Tuva.`,
      url: `https://humphrey.tuvalabs.co.ke/projects/${encodeURIComponent(project.slug)}`,
      ...(project.image_url ? { images: [project.image_url] } : {}),
    },
  };
}

export default async function HumphreyProject({ params }) {
  const { slug } = await params;
  const allProjects = await getPersonalProjects();
  const project = allProjects.find((item) => item.slug === slug);

  if (!project) notFound();

  const related = allProjects
    .filter((item) => item.slug !== project.slug)
    .slice(0, 3);

  const hasLive = Boolean(project.live_url);
  const hasRepo = Boolean(project.repo_url);
  const hasStack = Array.isArray(project.languages) && project.languages.length > 0;

  return (
    <div className="personal-home personal-project-detail">
      <section className="pd-hero">
        <div className="pp-hero-glow" aria-hidden="true" />
        <div className="pf-wrap">
          <Link className="pd-back" href="/projects">
            <span aria-hidden="true">&larr;</span> All projects
          </Link>

          <div className="pd-hero-grid">
            <div className="pd-hero-copy">
              <p className="pf-eyebrow pf-eyebrow-cyan">Project Overview</p>
              <h1 className="pd-h1">{project.title}</h1>
              {project.description && (
                <p className="pd-lead">{project.description}</p>
              )}

              <div className="pd-actions">
                {hasLive ? (
                  <a
                    className="pf-btn pf-btn-primary"
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Visit live site <span aria-hidden="true">&nearr;</span>
                  </a>
                ) : hasRepo ? (
                  <a
                    className="pf-btn pf-btn-primary"
                    href={project.repo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View source code <span aria-hidden="true">&nearr;</span>
                  </a>
                ) : (
                  <a
                    className="pf-btn pf-btn-primary"
                    href={`mailto:${SITE.personalEmail}`}
                  >
                    Ask about this build <span aria-hidden="true">&nearr;</span>
                  </a>
                )}

                {hasLive && hasRepo && (
                  <a
                    className="pf-btn pf-btn-ghost"
                    href={project.repo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View source code
                  </a>
                )}
              </div>
            </div>

            <aside className="pd-meta-card" aria-label="Project details">
              <div className="pd-meta-row">
                <span className="pd-meta-label">Access</span>
                <span className="pd-meta-value pd-status">
                  <span className="pf-dot" aria-hidden="true" />
                  {hasLive
                    ? 'Live link available'
                    : hasRepo
                      ? 'Public source'
                      : 'Portfolio entry'}
                </span>
              </div>

              {project.status && (
                <div className="pd-meta-row">
                  <span className="pd-meta-label">Status</span>
                  <span className="pd-meta-value pd-status">
                    <span className="pf-dot" aria-hidden="true" />
                    {project.status}
                  </span>
                </div>
              )}

              <div className="pd-meta-row">
                <span className="pd-meta-label">Engineer</span>
                <span className="pd-meta-value">Humphrey Tuva · TUVA LABS</span>
              </div>

              {hasStack && (
                <div className="pd-meta-stack">
                  <span className="pd-meta-label">Technologies</span>
                  <Tags list={project.languages} />
                </div>
              )}

              {(hasLive || hasRepo) && (
                <div className="pd-meta-links">
                  {hasLive && (
                    <a href={project.live_url} target="_blank" rel="noopener noreferrer">
                      Live site <span aria-hidden="true">&nearr;</span>
                    </a>
                  )}
                  {hasRepo && (
                    <a href={project.repo_url} target="_blank" rel="noopener noreferrer">
                      Source code <span aria-hidden="true">&nearr;</span>
                    </a>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* No transform/filter on .pd-stage so Shot's position:fixed lightbox stays viewport-locked */}
      <section className="pd-showcase">
        <div className="pf-wrap">
          <div className="pd-stage">
            <Shot p={project} big />
          </div>
          {project.image_url && (
            <p className="pd-stage-note">
              Click the preview to inspect full size.
            </p>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="pd-related">
          <div className="pf-wrap">
            <div className="pf-section-head">
              <div>
                <p className="pf-eyebrow">Keep exploring</p>
                <h2 className="pf-h2">More projects.</h2>
              </div>
              <Link className="pf-link-inline" href="/projects">
                View all <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>

            <div className="pp-grid">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/projects/${encodeURIComponent(item.slug)}`}
                  className="pp-card"
                >
                  <div className="pp-card-media">
                    <Shot p={item} />
                  </div>
                  <div className="pp-card-body">
                    <h3>{item.title}</h3>
                    {item.description && <p>{item.description}</p>}
                    <div className="pp-card-foot">
                      <span>View project</span>
                      <span className="pp-card-arrow" aria-hidden="true">&nearr;</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
