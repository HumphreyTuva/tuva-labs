'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
export default function WorkCarousel({ projects }) {
  const ref = useRef(), [can, setCan] = useState({ l: false, r: false });
  const upd = () => { const el = ref.current; if (!el) return; setCan({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 }); };
  useEffect(() => { upd(); addEventListener('resize', upd); return () => removeEventListener('resize', upd); }, []);
  const go = (d) => { const el = ref.current; el.scrollBy({ left: d * (el.children[0].offsetWidth + 14), behavior: 'smooth' }); };
  return (<div className="wrap2">
    {can.l && <button className="arr l" aria-label="Previous project" onClick={() => go(-1)}><Icon n="arrowl" /></button>}
    <div className="wc" ref={ref} onScroll={upd}>
      {projects.map((p) => (
        <Link key={p.slug} href={`/projects/${p.slug}`} className="wcard" style={p.image_url ? { backgroundImage: `url("${p.image_url}")` } : undefined}>
          {!p.image_url && <span className="ph">{p.title[0]}</span>}
          <div className="t"><h3>{p.title}</h3><p>{p.description}</p></div>
          <span className="go"><Icon n="arrow" /></span>
        </Link>
      ))}
    </div>
    {can.r && <button className="arr r" aria-label="Next project" onClick={() => go(1)}><Icon n="arrow" /></button>}
  </div>);
}
