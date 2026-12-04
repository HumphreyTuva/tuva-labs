'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import Icon from './Icon';
import { Tags } from './ProjectCard';
export default function FeaturedCarousel({ projects }) {
  const ref = useRef(), [i, setI] = useState(0);
  const onScroll = () => {
    const el = ref.current, x = el.scrollLeft + el.clientWidth / 2;
    let best = 0, d = 1e9;
    [...el.children].forEach((k, n) => { const dd = Math.abs(k.offsetLeft + k.offsetWidth / 2 - x); if (dd < d) { d = dd; best = n; } });
    setI(best);
  };
  const go = (n) => { const el = ref.current, k = el.children[n]; el.scrollTo({ left: k.offsetLeft - (el.clientWidth - k.offsetWidth) / 2, behavior: 'smooth' }); };
  return (<>
    <div className="fc" ref={ref} onScroll={onScroll}>
      {projects.map((p) => (
        <Link key={p.slug} href={`/projects/${p.slug}`} className="fcard">
          <div className="fshot">{p.image_url ? <img src={p.image_url} alt={`${p.title} screenshot`} loading="lazy" /> : <span>{p.title[0]}</span>}</div>
          <div className="fi"><h3>{p.title}</h3><p>{p.description}</p><Tags list={p.languages} max={3} /><span className="vp">View project <Icon n="arrow" /></span></div>
        </Link>
      ))}
    </div>
    {projects.length > 1 && <div className="dots">{projects.map((p, n) => <button key={p.slug} aria-label={`Show ${p.title}`} className={n === i ? 'on' : ''} onClick={() => go(n)} />)}</div>}
  </>);
}
