import Link from 'next/link';
import { getProjects } from '@/lib/projects';
import ProjectCard from '@/components/ProjectCard';
export const revalidate = 300;
export default async function Home() {
  const ps = (await getProjects()).slice(0, 3);
  return (<div className="wrap page">
    <div className="hero">
      <div className="eyebrow"><span className="dot" />Full-stack software engineer · Nairobi</div>
      <h1>Software that <span className="hl">businesses</span> run on.</h1>
      <p className="lead">Web apps, M-Pesa integrations and business automation, built end to end and running in production.</p>
      <div className="row"><Link className="btn p" href="/projects">See my work</Link><Link className="btn" href="/contact">Start a project</Link></div>
    </div>
    <h2 style={{ marginTop: 56, fontSize: 30 }}>Selected work</h2>
    <div className="grid">{ps.map((p) => <ProjectCard key={p.slug} p={p} />)}</div>
    <Link className="more" href="/projects">All projects →</Link>
  </div>);
}
