'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

function canOptimizeImage(src) {
  if (!src) return false;
  if (src.startsWith('/')) return true;
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && url.hostname === 'raw.githubusercontent.com';
  } catch {
    return false;
  }
}

const getStep = (el) =>
  el.children[0].offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 12);

export default function WorkCarousel({ projects, hrefBase = '/projects' }) {
  const ref = useRef();
  const resumeRef = useRef();
  const [can, setCan] = useState({ l: false, r: false });
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState({});

  const upd = () => {
    const el = ref.current;
    if (!el) return;
    setCan({
      l: el.scrollLeft > 4,
      r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  };

  useEffect(() => {
    upd();
    addEventListener('resize', upd);
    return () => removeEventListener('resize', upd);
  }, [projects.length]);

  useEffect(() => () => clearTimeout(resumeRef.current), []);

  useEffect(() => {
    const el = ref.current;
    if (!el || projects.length < 2 || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (document.hidden || !matchMedia('(max-width: 819px)').matches || !el.children.length) return;
      const box = el.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= innerHeight) return;
      const last = el.scrollWidth - el.clientWidth;
      const atEnd = el.scrollLeft >= last - 4;
      el.scrollTo({ left: atEnd ? 0 : Math.min(el.scrollLeft + getStep(el), last), behavior: 'smooth' });
    }, 4500);
    return () => clearInterval(timer);
  }, [projects.length, paused]);

  const pauseAuto = () => {
    clearTimeout(resumeRef.current);
    setPaused(true);
  };

  const resumeAuto = () => {
    clearTimeout(resumeRef.current);
    resumeRef.current = setTimeout(() => setPaused(false), 6000);
  };

  const go = (direction) => {
    const el = ref.current;
    if (!el?.children.length) return;
    el.scrollBy({ left: direction * getStep(el), behavior: 'smooth' });
  };

  return (
    <div className="wrap2">
      {can.l && (
        <button className="arr l" aria-label="Previous project" onClick={() => go(-1)}>
          <Icon n="arrowl" />
        </button>
      )}
      <div
        className="wc"
        ref={ref}
        onScroll={upd}
        onTouchStart={pauseAuto}
        onTouchEnd={resumeAuto}
        onTouchCancel={resumeAuto}
        onFocusCapture={pauseAuto}
        onBlurCapture={resumeAuto}
      >
        {projects.map((project, index) => {
          const isFirst = index === 0;
          const optimizable = canOptimizeImage(project.image_url);

          return (
            <Link
              key={project.slug}
              href={`${hrefBase}/${encodeURIComponent(project.slug)}`}
              className="wcard"
            >
              {project.image_url && !failed[project.slug] ? (
                <Image
                  className="wcard-image"
                  src={project.image_url}
                  alt={`${project.title} project preview`}
                  width={640}
                  height={360}
                  sizes={optimizable ? '(max-width: 819px) 88vw, 620px' : undefined}
                  priority={isFirst}
                  unoptimized={!optimizable}
                  onError={() => setFailed((state) => ({ ...state, [project.slug]: true }))}
                />
              ) : (
                <span className="ph">
                  <b>{project.title}</b>
                  <small>Project preview</small>
                </span>
              )}
              <div className="t">
                <h3>{project.title}</h3>
                <p>{project.description}</p>
              </div>
              <span className="go">
                <Icon n="arrow" />
              </span>
            </Link>
          );
        })}
      </div>
      {can.r && (
        <button className="arr r" aria-label="Next project" onClick={() => go(1)}>
          <Icon n="arrow" />
        </button>
      )}
    </div>
  );
}
