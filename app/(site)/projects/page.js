import { getProjects } from '@/lib/projects';
import ProjectGrid from '@/components/ProjectGrid';
import { Banner, CtaBand } from '@/components/Sections';
import PageJsonLd from '@/components/PageJsonLd';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('/projects', 'Software Projects and Portfolio', 'Explore software projects by TUVA LABS, including web platforms, business systems and Android applications built with technologies such as Django, React, Kotlin and PostgreSQL.', '/graphics/work.webp');
export const revalidate = 300;
export default async function Projects() {
  return (<>
    <PageJsonLd path="/projects" name="Software Projects and Portfolio" description="Explore software projects by TUVA LABS, including web platforms, business systems and Android applications." breadcrumbs={[["Home", ""], ["Our Work", "/projects"]]} />
    <Banner d="/graphics/work.svg" m="/graphics/work-m.svg" eyebrow="Our work" title="Ideas in Action." text="Systems built for real users and live businesses." />
    <section><div className="wrap"><ProjectGrid projects={await getProjects()} /></div></section>
    <CtaBand />
  </>);
}
