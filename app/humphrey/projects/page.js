import { getPersonalProjects } from '@/lib/personal-projects';

export const metadata = {
  title: 'Projects | Humphrey Tuva',
  description: 'Explore software projects by Humphrey Tuva and TUVA LABS.',
};

export const revalidate = 300;

export default async function HumphreyProjectsPage() {
  const projects = await getPersonalProjects();

  return <main className="personal-home personal-projects-page">
    <section className="personal-section"><div className="wrap">
      <div className="personal-section-heading"><div><div className="eyebrow">Portfolio</div><h1 className="h2">All projects</h1><p className="sub">Web, mobile, and business software built to solve real needs.</p></div></div>
      {projects.length ? <div className="personal-project-grid">{projects.map((project) => <a className="personal-project" href={project.live_url || project.repo_url} target="_blank" rel="noreferrer" key={project.slug}>
        <div className="personal-project-image">{project.image_url ? <img src={project.image_url} alt={`${project.title} preview`} loading="lazy" decoding="async" /> : <span>{project.title}</span>}</div>
        <div className="personal-project-body"><h2>{project.title}</h2><p>{project.description}</p><div className="personal-project-tags">{(project.languages || []).slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div><strong>{project.live_url ? 'View live project' : 'View source code'} <span aria-hidden="true">&nearr;</span></strong></div>
      </a>)}</div> : <p className="sub personal-project-empty">No projects published yet. Check back soon.</p>}
    </div></section>
  </main>;
}
