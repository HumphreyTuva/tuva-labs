'use client';
import { useState } from 'react';
import ProjectCard from './ProjectCard';
export default function ProjectGrid({ projects }) {
  const [f, setF] = useState('All');
  const tags = ['All', ...new Set(projects.flatMap((p) => p.languages || []))].slice(0, 9);
  return (<>
    <div className="chips" role="group" aria-label="Filter projects by technology">{tags.map((t) => <button key={t} type="button" aria-pressed={t === f} className={'chip' + (t === f ? ' on' : '')} onClick={() => setF(t)}>{t}</button>)}</div>
    <div className="pgrid" aria-live="polite">{projects.filter((p) => f === 'All' || (p.languages || []).includes(f)).map((p) => <ProjectCard key={p.slug} p={p} />)}</div>
  </>);
}
