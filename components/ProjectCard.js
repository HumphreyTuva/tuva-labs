'use client';
import { useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
export const Tags = ({ list, max }) => <div className="tags">{(list || []).slice(0, max || 99).map((t) => <span key={t} className="tag">{t}</span>)}</div>;
export function Shot({ p, big }) {
  const [failedSrc, setFailedSrc] = useState('');
  const hasImage = p.image_url && failedSrc !== p.image_url;
  return <div className={big ? 'big project-shot' : 'im project-shot'} role="img" aria-label={`${p.title} project preview`}>
    {hasImage ? <img src={p.image_url} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(p.image_url)} /> :
      <span className="shot-fallback" aria-hidden="true"><b>{p.title}</b><small>Project preview</small></span>}
  </div>;
}
export default function ProjectCard({ p }) {
  return (<Link className="pc" href={`/projects/${p.slug}`}><Shot p={p} />
    <div className="bd"><h2>{p.title}</h2><p>{p.description}</p><Tags list={p.languages} max={3} /><span className="vp">View project <Icon n="arrow" /></span></div>
  </Link>);
}
