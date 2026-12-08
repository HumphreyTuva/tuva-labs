import Link from 'next/link';
import Icon from './Icon';
export const Tags = ({ list, max }) => <div className="tags">{(list || []).slice(0, max || 99).map((t) => <span key={t} className="tag">{t}</span>)}</div>;
export function Shot({ p, big }) {
  return <div className={big ? 'big' : 'im'} role="img" aria-label={`${p.title} screenshot`} style={p.image_url ? { backgroundImage: `url("${p.image_url}")` } : undefined}>{!p.image_url && p.title[0]}</div>;
}
export default function ProjectCard({ p }) {
  return (<Link className="pc" href={`/projects/${p.slug}`}><Shot p={p} />
    <div className="bd"><h3>{p.title}</h3><p>{p.description}</p><Tags list={p.languages} max={3} /><span className="vp">View project <Icon n="arrow" /></span></div>
  </Link>);
}
