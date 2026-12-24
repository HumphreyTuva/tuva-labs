'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Icon from './Icon';
export const Tags = ({ list, max }) => <div className="tags">{(list || []).slice(0, max || 99).map((t) => <span key={t} className="tag">{t}</span>)}</div>;
export function Shot({ p, big }) {
  const [failedSrc, setFailedSrc] = useState('');
  const [zoom, setZoom] = useState(false);
  const triggerRef = useRef(null);
  const hasImage = p.image_url && failedSrc !== p.image_url;
  useEffect(() => {
    if (!zoom) return;
    const onKeyDown = (event) => { if (event.key === 'Escape') setZoom(false); };
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (triggerRef.current?.isConnected) triggerRef.current.focus();
      triggerRef.current = null;
    };
  }, [zoom]);
  const lightbox = zoom && hasImage ? <div className="shot-lightbox" role="dialog" aria-modal="true" aria-label={`${p.title} full-screen preview`} onClick={(event) => { if (event.target === event.currentTarget) setZoom(false); }}>
    <button className="shot-close" type="button" autoFocus aria-label="Close full-screen preview" onClick={() => setZoom(false)}><Icon n="x" /></button>
    <img src={p.image_url} alt={`${p.title} project preview`} />
  </div> : null;
  return <>
    <div className={big ? 'big project-shot' : 'im project-shot'} role={big ? 'group' : 'img'} aria-label={`${p.title} project preview`}>
      {hasImage ? <img src={p.image_url} alt={`${p.title} project preview`} loading="lazy" decoding="async" onError={() => setFailedSrc(p.image_url)} /> :
        <span className="shot-fallback" aria-hidden="true"><b>{p.title}</b><small>Project preview</small></span>}
      {big && hasImage && <button className="shot-zoom" type="button" aria-label={`View ${p.title} preview full screen`} onClick={(event) => { triggerRef.current = event.currentTarget; setZoom(true); }}><Icon n="expand" /></button>}
    </div>
    {lightbox && typeof document !== 'undefined' ? createPortal(lightbox, document.body) : null}
  </>;
}
export default function ProjectCard({ p }) {
  return (<Link className="pc" href={`/projects/${p.slug}`}><Shot p={p} />
    <div className="bd"><h2>{p.title}</h2><p>{p.description}</p><Tags list={p.languages} max={3} /><span className="vp">View project <Icon n="arrow" /></span></div>
  </Link>);
}
