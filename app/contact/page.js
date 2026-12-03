import { SITE } from '@/lib/config';
import { Tags } from '@/components/ProjectCard';
export const metadata = { title: 'Contact · Humphrey Tuva Ngalla' };
export default function Contact() {
  return (<div className="wrap page"><h2>Start a project.</h2><p className="lead">Tell me what you’re building. I’ll reply with a clear next step.</p>
    <div className="row"><a className="btn p" href={`mailto:${SITE.email}`}>Email me</a><a className="btn" href={SITE.linkedin} target="_blank" rel="noopener">LinkedIn</a><a className="btn" href={SITE.github} target="_blank" rel="noopener">GitHub</a></div>
    <div className="box"><h2 style={{ fontSize: 28 }}>About</h2>
      <p>I’m Humphrey Tuva Ngalla, founder of Tuva Labs. I design and ship full-stack software with Django, React and Kotlin, from architecture through deployment. I’m also open to full-time and contract engineering roles, remote included.</p>
      <Tags list={['Python', 'Django', 'React', 'Kotlin', 'PostgreSQL', 'M-Pesa Daraja', 'Docker']} /></div></div>);
}
