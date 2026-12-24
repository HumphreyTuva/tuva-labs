'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { SITE } from '@/lib/config';
const L = [['/', 'Home'], ['/services', 'Services'], ['/projects', 'Our Work'], ['/about', 'About'], ['/contact', 'Contact']];
const T = [['/', 'Home', 'home'], ['/services', 'Services', 'sparkles'], ['/projects', 'Our Work', 'grid'], ['/contact', 'Contact', 'mail']];
const LOGO = '/logo/tuvalogo-ui-optimized.webp';
export default function Nav({ personal = false }) {
  const path = usePathname(), top = useRef(), bar = useRef(), menuButton = useRef(), menuSheet = useRef(), [menu, setMenu] = useState(false), [activeHash, setActiveHash] = useState('#home');
  const personalBase = path.startsWith('/humphrey') ? '/humphrey' : '';
  const personalProjectsPage = personal && path.endsWith('/projects');
  const personalProjectDetail = personal && /^\/(?:humphrey\/)?projects\/[^/]+$/.test(path);
  const personalSubpage = personalProjectsPage || personalProjectDetail;
  const personalHome = personalBase || '/';
  const personalProjects = `${personalBase}/projects`;
  const personalSection = (id) => personalSubpage ? `${personalHome}#${id}` : `#${id}`;
  const links = personal ? (personalSubpage ? [[personalHome, 'Home'], [personalProjects, 'Projects'], [personalSection('about'), 'About'], [personalSection('experience'), 'Experience'], [personalSection('contact'), 'Contact']] : [['#home', 'Home'], ['#projects', 'Projects'], ['#about', 'About'], ['#experience', 'Experience'], ['#contact', 'Contact']]) : L;
  const tabs = personal ? (personalSubpage ? [[personalHome, 'Home', 'home'], [personalProjects, 'Projects', 'grid'], [personalSection('about'), 'About', 'layers'], [personalSection('contact'), 'Contact', 'mail']] : [['#home', 'Home', 'home'], ['#projects', 'Projects', 'grid'], ['#about', 'About', 'layers'], ['#contact', 'Contact', 'mail']]) : T;
  const on = (h) => personal ? (personalSubpage ? h.endsWith('/projects') && (personalProjectsPage || personalProjectDetail) : activeHash === (h === '#home' ? '#home' : h)) : (h === '/' ? path === '/' : path.startsWith(h));
  const closeMenu = () => setMenu(false);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!personal) return undefined;
    if (personalSubpage) {
      setActiveHash('');
      return undefined;
    }
    const sections = links.map(([hash]) => document.getElementById(hash.slice(1))).filter(Boolean);
    const update = () => {
      const marker = (top.current?.getBoundingClientRect().bottom || 84) + 24;
      const hashTarget = sections.find((section) => `#${section.id}` === window.location.hash);
      const hashRect = hashTarget?.getBoundingClientRect();
      const anchored = hashRect && hashRect.top <= window.innerHeight * 0.7 && hashRect.bottom > marker;
      const current = anchored ? hashTarget : sections.filter((section) => section.getBoundingClientRect().top <= marker).at(-1) || sections[0];
      if (current) setActiveHash((active) => active === `#${current.id}` ? active : `#${current.id}`);
    };
    const updateFromHash = () => {
      const hash = window.location.hash;
      if (hash && sections.some((section) => `#${section.id}` === hash)) setActiveHash(hash);
      requestAnimationFrame(update);
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    addEventListener('hashchange', updateFromHash);
    requestAnimationFrame(update);
    return () => {
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      removeEventListener('hashchange', updateFromHash);
    };
  }, [personal, personalSubpage, path]);
  useEffect(() => {
    if (!menu) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuSheet.current?.querySelector('button, a')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenu(false);
        menuButton.current?.focus();
      } else if (event.key === 'Tab') {
        const links = [...(menuSheet.current?.querySelectorAll('a[href], button:not(:disabled)') || [])];
        if (!links.length) return;
        if (!menuSheet.current?.contains(document.activeElement)) {
          event.preventDefault();
          links[event.shiftKey ? links.length - 1 : 0].focus();
        } else if (event.shiftKey && document.activeElement === links[0]) {
          event.preventDefault();
          links[links.length - 1].focus();
        } else if (!event.shiftKey && document.activeElement === links[links.length - 1]) {
          event.preventDefault();
          links[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menu]);
  useEffect(() => {
    const b = bar.current;
    const pos = () => [top.current, b].forEach((n) => { const p = n?.querySelector('.pill'), a = n?.querySelector('a.on'); if (!p || !a || !a.offsetWidth) return; p.style.width = a.offsetWidth + 'px'; p.style.transform = `translateX(${a.offsetLeft}px)`; });
    let ly = 0;
    const sc = () => { const y = scrollY; b.classList.toggle('min', y > ly && y > 80); ly = y; pos(); };
    const te = (e) => { if (e.target === b) pos(); };
    const pm = (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px'); };
    pos(); addEventListener('scroll', sc, { passive: true }); addEventListener('resize', pos); addEventListener('load', pos);
    b.addEventListener('transitionend', te); b.addEventListener('pointermove', pm);
    return () => { removeEventListener('scroll', sc); removeEventListener('resize', pos); removeEventListener('load', pos); b.removeEventListener('transitionend', te); b.removeEventListener('pointermove', pm); };
  }, [path, activeHash]);
  const brand = personal ? <><span className="personal-mark" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M57 9 83 24Q89 27.5 89 34v32q0 6.5-6 10L57 91q-7 4-14 0L17 76q-6-3.5-6-10V34q0-6.5 6-10L43 9q7-4 14 0Z" /></svg><b>HT</b></span><span className="personal-brand-copy"><strong>Humphrey Tuva Ngalla</strong><small>Software Engineer</small></span></> : <img className="logo" alt="TUVA LABS logo" src={LOGO} fetchPriority="high" />;
  const email = personal ? SITE.personalEmail : SITE.email;
  return (<>
    <nav className="top" ref={top}>
      <Link className={'brand' + (personal ? ' personal-brand' : '')} href={personal ? (personalSubpage ? personalHome : '#home') : '/'} aria-label={personal ? 'Humphrey Tuva home' : 'Tuva Labs'}>{brand}</Link>
      <div className="tl"><span className="pill" />{links.map(([h, l]) => <Link key={h} href={h} onClick={closeMenu} className={on(h) ? 'on' : ''}>{l}</Link>)}</div>
      <Link className="btn d gt" href={personal ? (personalSubpage ? personalSection('contact') : '#contact') : '/contact'} onClick={closeMenu}>
        {personal ? 'Hire me' : 'Get in Touch'} {personal ? <span aria-hidden="true">→</span> : <Icon n="plane" />}
      </Link>
    </nav>
    <Link className={'mlogo' + (personal ? ' personal-brand' : '')} href={personal ? (personalSubpage ? personalHome : '#home') : '/'} aria-label={personal ? 'Humphrey Tuva home' : 'Tuva Labs'}>{brand}</Link>
    <nav className="tabs" ref={bar}>
      <span className="pill" />{tabs.map(([h, l, i]) => <Link key={h} href={h} onClick={closeMenu} className={on(h) ? 'on' : ''}><i><Icon n={i} /></i>{l}</Link>)}
    </nav>
    <button ref={menuButton} className="menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} aria-controls="mobile-navigation" onClick={() => setMenu(!menu)}><Icon n={menu ? 'x' : 'menu'} /></button>
    <div className={'dim nav-dim' + (menu ? ' o' : '')} onClick={() => { setMenu(false); menuButton.current?.focus(); }} />
    <div id="mobile-navigation" ref={menuSheet} className={'sheet nav-sheet' + (menu ? ' o' : '')} role="dialog" aria-modal={menu} aria-label="Site navigation" inert={!menu}>
      <div className="nav-sheet-head">
        {personal ? <div className="personal-sheet-brand">{brand}</div> : <img className="logo" alt="TUVA LABS logo" src={LOGO} />}
        <button className="nav-sheet-close" type="button" aria-label="Close menu" onClick={() => { setMenu(false); menuButton.current?.focus(); }}><Icon n="x" /></button>
      </div>
      <div className="mlinks">
        {links.map(([h, l]) => <Link key={h} href={h} onClick={closeMenu}>{l}</Link>)}
        {[[SITE.github, 'GitHub'], [SITE.linkedin, 'LinkedIn'], [`mailto:${email}`, 'Email']].map(([h, l]) => <a key={l} href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noopener">{l}</a>)}
      </div>
    </div>
  </>);
}
