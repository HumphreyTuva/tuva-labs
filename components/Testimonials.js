import { TESTIMONIALS } from '@/lib/config';
export default function Testimonials() {
  if (!TESTIMONIALS.length) return null;
  return (<section><div className="wrap">
    <div className="eyebrow">What our clients say</div><h2 className="h2">Trusted by Innovators</h2>
    <div className="pgrid">{TESTIMONIALS.map((t) => (
      <figure className="quote" key={t.name}><blockquote>“{t.text}”</blockquote><figcaption><b>{t.name}</b><span>{t.role}</span></figcaption></figure>
    ))}</div>
  </div></section>);
}
