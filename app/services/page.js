import { SERVICES } from '@/lib/services';
import { Banner, CtaBand } from '@/components/Sections';
import Icon from '@/components/Icon';
export const metadata = { title: 'Services · Tuva Labs' };
export default function Services() {
  return (<>
    <Banner d="/graphics/svc.webp" m="/graphics/svc-m.webp" eyebrow="Our services" title="Comprehensive Software Engineering Solutions" text="From concept to deployment, built to be simple to use and built to last." />
    <section><div className="wrap"><div className="sgrid">{SERVICES.map((s) => (
      <div key={s.t} className="sc"><span className="ic"><Icon n={s.i} /></span><span className="tx"><b>{s.t}</b><em>{s.d}</em></span></div>
    ))}</div></div></section>
    <CtaBand />
  </>);
}
