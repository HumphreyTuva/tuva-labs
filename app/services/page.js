import Link from 'next/link';
import { SERVICES } from '@/lib/services';
import { Banner, CtaBand } from '@/components/Sections';
import Icon from '@/components/Icon';
import PageJsonLd from '@/components/PageJsonLd';
import JsonLd from '@/components/JsonLd';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/config';
export const metadata = pageMetadata('/services', 'Software Development Services in Kenya', 'Explore TUVA LABS services in Nairobi, Kenya: website and web app development, mobile applications, desktop software, custom software engineering, business automation, AI solutions and API integrations.', '/graphics/svc.webp');
const FAQS = [
  ['What does TUVA LABS do?', 'TUVA LABS designs and builds websites, web and mobile applications, desktop software, APIs and business automation solutions.'],
  ['Does TUVA LABS develop websites and web applications?', 'Yes. TUVA LABS builds modern, responsive websites and web platforms for businesses and organisations.'],
  ['Does TUVA LABS build mobile applications?', 'Yes. Mobile application work includes Android and cross-platform applications.'],
  ['Does TUVA LABS provide AI automation?', 'TUVA LABS offers AI solutions such as assistants, intelligent automation and integrations. Contact the team to discuss whether a specific use case is a fit.'],
  ['Can TUVA LABS build custom business software?', 'TUVA LABS develops software around business workflows, including desktop solutions, APIs and automation tools. Contact the team to discuss your requirements and project scope.'],
  ['Where does TUVA LABS provide software development services?', 'TUVA LABS is based in Nairobi, Kenya, and works with organisations in Kenya and beyond.'],
];
export default function Services() {
  const serviceSchemas = SERVICES.map((s) => ({ '@context': 'https://schema.org', '@type': 'Service', name: s.t, url: `${SITE.url}/services/${s.slug}`, description: s.d, provider: { '@id': `${SITE.url}/#organization` }, areaServed: [{ '@type': 'City', name: SITE.city }, { '@type': 'Country', name: SITE.country }] }));
  const faqSchema = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (<>
    <PageJsonLd path="/services" name="Software Development Services in Kenya" description="Website development, mobile apps, desktop software, custom software engineering, business automation, AI solutions and API integrations from TUVA LABS." breadcrumbs={[["Home", ""], ["Services", "/services"]]} />
    <JsonLd data={[...serviceSchemas, faqSchema]} />
    <Banner d="/graphics/svc.svg" m="/graphics/svc-m.svg" eyebrow="Our services" title="Comprehensive Software Engineering Solutions" text="From concept to deployment, built to be simple to use and built to last." />
    <section><div className="wrap"><div className="sgrid">{SERVICES.map((s) => (
      <Link key={s.t} href={`/services/${s.slug}`} className="sc"><span className="ic"><Icon n={s.i} /></span><span className="tx"><h2>{s.t}</h2><em>{s.d}</em></span><span className="go"><Icon n="arrow" /></span></Link>
    ))}</div></div></section>
    <section><div className="wrap"><div className="faq"><div className="eyebrow">Common questions</div><h2 className="h2">Software development in Kenya</h2>
      {FAQS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </div></div></section>
    <CtaBand />
  </>);
}
