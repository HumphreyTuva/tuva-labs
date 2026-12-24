import Link from 'next/link';
import Icon from './Icon';
import { SITE } from '@/lib/config';
export default function Footer() {
  const links = [['/', 'Home'], ['/services', 'Services'], ['/projects', 'Our Work'], ['/about', 'About'], ['/contact', 'Contact']];
  return (<footer className="foot"><div className="wrap">
    <div className="frow">
      <Link href="/" aria-label="Tuva Labs"><img className="flogo" alt="TUVA LABS logo" src="/logo/tuvalogo-ui-optimized.webp" loading="lazy" decoding="async" /></Link>
      <nav className="fnav">{links.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
      <div className="fct">
        <a href={SITE.phoneHref}><Icon n="phoneCall" />{SITE.phone}</a>
        <a href={`mailto:${SITE.email}`}><Icon n="mail" />{SITE.email}</a>
        <span className="soc">
          <a href={SITE.companyLinkedin} target="_blank" rel="noopener" aria-label="LinkedIn"><Icon n="linkedin" /></a>
          <a href={SITE.github} target="_blank" rel="noopener" aria-label="GitHub"><Icon n="github" /></a>
        </span>
      </div>
    </div>
    <div className="fbot"><span>© {new Date().getFullYear()} Tuva Labs. All rights reserved.</span><span>Transform • Understand • Validate • Achieve</span></div>
  </div></footer>);
}
