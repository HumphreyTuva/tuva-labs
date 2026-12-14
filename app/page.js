import Link from 'next/link';
import { getProjects } from '@/lib/projects';
import { SERVICES } from '@/lib/services';
import { CtaBand } from '@/components/Sections';
import WorkCarousel from '@/components/WorkCarousel';
import Testimonials from '@/components/Testimonials';
import Icon from '@/components/Icon';
import PageJsonLd from '@/components/PageJsonLd';
import { SITE } from '@/lib/config';
const HOME_DESCRIPTION = 'TUVA LABS is a Nairobi software engineering and digital solutions company building custom websites, web and mobile applications, desktop software, APIs and business automation for organisations in Kenya and beyond.';
export const revalidate = 300;
export default async function Home() {
  const all = await getProjects();
  const stats = [
    ['rocket', all.length, 'Projects built'],
    ['zap', all.filter((p) => p.live_url).length, 'Live sites'],
    ['layers', new Set(all.flatMap((p) => p.languages || [])).size, 'Technologies'],
    ['shield', 'End to end', 'Design to deployment'],
  ];
  return (<>
    <PageJsonLd path="/" name="TUVA LABS | Software Engineering and Digital Solutions in Nairobi, Kenya" description={HOME_DESCRIPTION} />
    <section className="hero">
      <picture className="hero-media">
        <source media="(min-width: 820px)" srcSet="/hero/hero.webp" />
        <img src="/hero/hero-mobile.webp" alt="" fetchPriority="high" />
      </picture>
      <div className="wrap"><div className="in">
        <div className="eyebrow">Software engineering · Digital solutions</div>
        <h1>Transform Your Ideas into <span className="hl">Powerful</span> Digital Solutions.</h1>
        <p className="lead">{SITE.name} is a software engineering company in Nairobi, Kenya. We design, build and scale modern software — websites, mobile apps, desktop solutions and business automation tools for organisations in Kenya and beyond.</p>
        <div className="row">
          <Link className="btn p" href="/contact">Start a Project <Icon n="arrow" /></Link>
          <Link className="btn o" href="/projects">View Our Work</Link>
        </div>
        <div className="trust"><Icon n="shield" /><span><strong>Production-ready software</strong><small>For businesses in Kenya and beyond</small></span></div>
      </div></div>
    </section>

    <section><div className="wrap ctr">
      <div className="eyebrow">Our services</div>
      <h2 className="h2">Comprehensive Software Engineering Solutions</h2>
      <p className="sub">From concept to deployment, we deliver reliable, scalable and innovative solutions tailored to your needs.</p>
      <div className="sgrid">{SERVICES.filter((s) => s.home).map((s) => (
        <Link key={s.t} href={`/services/${s.slug}`} className="sc"><span className="ic"><Icon n={s.i} /></span><span className="tx"><h3>{s.t}</h3><em>{s.d}</em></span><span className="go"><Icon n="arrow" /></span></Link>
      ))}</div>
    </div></section>

    <section className="work-band"><div className="wrap work">
      <div className="work-intro">
        <div className="eyebrow">Our work</div>
        <h2 className="h2">Ideas in Action.</h2>
        <p className="sub">Explore some of our recent projects.</p>
        <Link className="btn p" style={{ marginTop: 18 }} href="/projects">View Our Portfolio <Icon n="arrow" /></Link>
      </div>
      <WorkCarousel projects={all.slice(0, 3)} />
    </div></section>

    <section><div className="wrap"><div className="why" style={{ '--bld': 'url(/graphics/building.webp)' }}>
      <div className="why-intro">
        <div className="eyebrow lt">Why Tuva Labs?</div>
        <h2 className="h2">Innovation. Reliability. Impact.</h2>
        <p>We’re more than developers — we’re your long-term technology partner.</p>
        <Link className="more" href="/about">Learn More <Icon n="arrow" /></Link>
      </div>
      <div className="sts">{stats.map(([i, n, l]) => <div key={l}><Icon n={i} /><b>{n}</b><span>{l}</span></div>)}</div>
    </div></div></section>

    <Testimonials />
    <CtaBand />
  </>);
}
