import { getProjects } from '@/lib/projects';
import ProjectGrid from '@/components/ProjectGrid';
import { Banner, CtaBand } from '@/components/Sections';
export const revalidate = 300;
export const metadata = { title: 'Our Work · Tuva Labs' };
export default async function Projects() {
  return (<>
    <Banner d="/graphics/work.webp" m="/graphics/work-m.webp" eyebrow="Our work" title="Ideas in Action." text="Systems built for real users and live businesses." />
    <section><div className="wrap"><ProjectGrid projects={await getProjects()} /></div></section>
    <CtaBand />
  </>);
}
