'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
export default function WorkCarousel({ projects, hrefBase = '/projects' }) {
  const ref = useRef(), resumeRef = useRef(), [can, setCan] = useState({ l: false, r: false }), [paused, setPaused] = useState(false), [failed, setFailed] = useState({});
  const upd = () => { const el = ref.current; if (!el) return; setCan({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 }); };
  useEffect(() => { upd(); addEventListener('resize', upd); return () => removeEventListener('resize', upd); }, []);
  useEffect(() => () => clearTimeout(resumeRef.current), []);
  useEffect(() => {
    const el = ref.current;
    if (!el || projects.length < 2 || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (document.hidden || !matchMedia('(max-width: 819px)').matches) return;
      const box = el.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= innerHeight) return;
      const step = el.children[0].offsetWidth + 12;
      const last = el.scrollWidth - el.clientWidth;
      const atEnd = el.scrollLeft >= last - 4;
      el.scrollTo({ left: atEnd ? 0 : Math.min(el.scrollLeft + step, last), behavior: 'smooth' });
    }, 4500);
    return () => clearInterval(timer);
  }, [projects.length, paused]);
  const pauseAuto = () => { clearTimeout(resumeRef.current); setPaused(true); };
  const resumeAuto = () => { clearTimeout(resumeRef.current); resumeRef.current = setTimeout(() => setPaused(false), 6000); };
  const go = (d) => { const el = ref.current; el.scrollBy({ left: d * (el.children[0].offsetWidth + 12), behavior: 'smooth' }); };
  return (<div className="wrap2">
    {can.l && <button className="arr l" aria-label="Previous project" onClick={() => go(-1)}><Icon n="arrowl" /></button>}
    <div className="wc" ref={ref} onScroll={upd} onTouchStart={pauseAuto} onTouchEnd={resumeAuto} onTouchCancel={resumeAuto} onFocusCapture={pauseAuto} onBlurCapture={resumeAuto}>
      {projects.map((p) => (
        <Link key={p.slug} href={`${hrefBase}/${encodeURIComponent(p.slug)}`} className="wcard">
          {p.image_url && !failed[p.slug] ? <img className="wcard-image" src={p.image_url} alt="" loading="lazy" decoding="async" onError={() => setFailed((state) => ({ ...state, [p.slug]: true }))} /> :
            <span className="ph"><b>{p.title}</b><small>Project preview</small></span>}
          <div className="t"><h3>{p.title}</h3><p>{p.description}</p></div>
          <span className="go"><Icon n="arrow" /></span>
        </Link>
      ))}
    </div>
    {can.r && <button className="arr r" aria-label="Next project" onClick={() => go(1)}><Icon n="arrow" /></button>}
  </div>);
}
