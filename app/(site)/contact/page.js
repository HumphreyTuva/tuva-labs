import { SITE } from '@/lib/config';
import { Banner } from '@/components/Sections';
import Icon from '@/components/Icon';
import PageJsonLd from '@/components/PageJsonLd';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('/contact', 'Contact in Nairobi, Kenya', 'Contact TUVA LABS about software development, mobile applications, custom business software, APIs and automation. Email tuvalabs@gmail.com or call +254 113 631 232.', '/graphics/contact.webp');
export default function Contact() {
  const items = [
    ['mail', 'Email', SITE.email, `mailto:${SITE.email}`],
    ['phoneCall', 'Phone', SITE.phone, SITE.phoneHref],
    ['linkedin', 'LinkedIn', 'TUVA LABS', SITE.companyLinkedin],
    ['github', 'GitHub', 'HumphreyTuva', SITE.github],
  ];
  return (<>
    <PageJsonLd path="/contact" name="Contact TUVA LABS in Nairobi, Kenya" description="Contact TUVA LABS about software development, mobile applications, custom business software, APIs and automation." breadcrumbs={[["Home", ""], ["Contact", "/contact"]]} />
    <Banner d="/graphics/contact.svg" m="/graphics/contact-m.svg" eyebrow="Get in touch" title="Start a project." text="Tell us what you’re building. We’ll reply with a clear next step." />
    <section><div className="wrap"><div className="sgrid">{items.map(([i, l, v, h]) => (
      <a key={l} className="sc" href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noopener"><span className="ic"><Icon n={i} /></span><span className="tx"><b>{l}</b><em>{v}</em></span><span className="go"><Icon n="arrow" /></span></a>
    ))}</div></div></section>
  </>);
}
