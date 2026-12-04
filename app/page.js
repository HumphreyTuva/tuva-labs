import Link from 'next/link';
import { getProjects } from '@/lib/projects';
import FeaturedCarousel from '@/components/FeaturedCarousel';
import Testimonials from '@/components/Testimonials';
import Icon from '@/components/Icon';
export const revalidate = 300;
export default async function Home() {
  const all = await getProjects();
  const stats = [
    ['code', all.length, 'Projects'],
    ['zap', all.filter((p) => p.live_url).length, 'Live sites'],
    ['layers', new Set(all.flatMap((p) => p.languages || [])).size, 'Technologies'],
    ['globe', 'Remote', 'Open to roles'],
  ];
  return (<div className="wrap page">
    <div className="hero">
      <div className="eyebrow"><span className="dot" />Full-stack software engineer · Nairobi</div>
      <h1>Software that <span className="hl">businesses</span> run on<span className="hl">.</span></h1>
      <p className="lead">Web apps, M-Pesa integrations and business automation, built end to end and running in production.</p>
      <div className="row">
        <Link className="btn cta" href="/projects">See my work <Icon n="arrow" /></Link>
        <Link className="btn ring" href="/contact">Start a project <Icon n="rocket" /></Link>
      </div>
    </div>
    <div className="sec" style={{ marginTop: 44 }}>Selected work</div>
    <FeaturedCarousel projects={all.slice(0, 5)} />
    <div className="stats">{stats.map(([i, n, l]) => <div key={l}><Icon n={i} /><b>{n}</b><span>{l}</span></div>)}</div>
    <Testimonials />
    <Link className="more" href="/projects">All projects →</Link>
  </div>);
}
