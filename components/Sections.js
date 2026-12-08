import Link from 'next/link';
import Icon from './Icon';
export function Banner({ d, m, eyebrow, title, text }) {
  return (<header className="banner" style={{ '--d': `url(${d})`, '--m': `url(${m || d})` }}><div className="wrap">
    <div className="in glass"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{text && <p className="lead">{text}</p>}</div>
  </div></header>);
}
export function CtaBand() {
  return (<section><div className="wrap"><div className="cta">
    <Icon n="plane" className="plane" />
    <div className="cx"><h2>Let’s Build Something Great Together</h2><p>Have a project in mind? Get in touch with us today.</p></div>
    <Link className="btn p" href="/contact">Contact Us <Icon n="arrow" /></Link>
  </div></div></section>);
}
