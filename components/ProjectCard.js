import Link from 'next/link';
import Icon from './Icon';
export function Shot({ p, big }) {
  const cls = big ? 'big' : 'shot';
  return p.image_url
    ? <div className={cls} style={{ padding: 0, overflow: 'hidden' }}><img src={p.image_url} alt={`${p.title} screenshot`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} /></div>
    : <div className={cls} style={{ fontWeight: 700, color: 'var(--mut)', fontSize: big ? 64 : 42 }}>{p.title[0]}</div>;
}
export const Tags = ({ list, max }) => <div className="tags">{(list || []).slice(0, max || 99).map((t) => <span key={t} className="tag">{t}</span>)}</div>;
export default function ProjectCard({ p }) {
  return (<Link className="card" href={`/projects/${p.slug}`}>
    <Shot p={p} />
    <div className="bd"><h3>{p.title}</h3><p>{p.description}</p><Tags list={p.languages} />
      <span className="vp">View project <Icon n="arrow" /></span></div>
  </Link>);
}
