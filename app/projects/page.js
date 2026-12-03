import { getProjects } from '@/lib/projects';
import ProjectGrid from '@/components/ProjectGrid';
export const revalidate = 300;
export const metadata = { title: 'Projects · Humphrey Tuva Ngalla' };
export default async function Projects() {
  return (<div className="wrap page"><h2>Projects</h2><p className="lead" style={{ margin: 0 }}>Systems built for real users and live businesses.</p><ProjectGrid projects={await getProjects()} /></div>);
}
