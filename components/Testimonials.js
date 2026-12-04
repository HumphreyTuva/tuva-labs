import { TESTIMONIALS } from '@/lib/config';
export default function Testimonials() {
  if (!TESTIMONIALS.length) return null;
  return (<>
    <div className="sec" style={{ marginTop: 44 }}>Kind words</div>
    <div className="grid">{TESTIMONIALS.map((t) => (
      <figure className="quote" key={t.name}><blockquote>“{t.text}”</blockquote><figcaption><b>{t.name}</b><span>{t.role}</span></figcaption></figure>
    ))}</div>
  </>);
}
