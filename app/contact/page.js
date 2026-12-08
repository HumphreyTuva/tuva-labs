import { SITE } from '@/lib/config';
import { Banner } from '@/components/Sections';
import Icon from '@/components/Icon';
export const metadata = { title: 'Contact · Tuva Labs' };
export default function Contact() {
  const items = [
    ['mail', 'Email', SITE.email, `mailto:${SITE.email}`],
    ['phoneCall', 'Phone', SITE.phone, SITE.phoneHref],
    ['linkedin', 'LinkedIn', 'humphrey-tuva', SITE.linkedin],
    ['github', 'GitHub', 'HumphreyTuva', SITE.github],
  ];
  return (<>
    <Banner d="/graphics/contact.webp" m="/graphics/contact-m.webp" eyebrow="Get in touch" title="Start a project." text="Tell us what you’re building. We’ll reply with a clear next step." />
    <section><div className="wrap"><div className="sgrid">{items.map(([i, l, v, h]) => (
      <a key={l} className="sc" href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noopener"><span className="ic"><Icon n={i} /></span><span className="tx"><b>{l}</b><em>{v}</em></span><span className="go"><Icon n="arrow" /></span></a>
    ))}</div></div></section>
  </>);
}
