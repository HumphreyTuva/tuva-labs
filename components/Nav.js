'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { SITE } from '@/lib/config';
const L = [['/', 'Home'], ['/services', 'Services'], ['/projects', 'Our Work'], ['/about', 'About'], ['/contact', 'Contact']];
const T = [['/', 'Home', 'home'], ['/services', 'Services', 'sparkles'], ['/projects', 'Our Work', 'grid'], ['/contact', 'Contact', 'mail']];
const LOGO_ON_LIGHT = '/logo/tuva-labs-logo-dark-800.png';
const LOGO_ON_DARK = '/logo/tuva-labs-logo-800.png';
export default function Nav() {
  const path = usePathname(), top = useRef(), bar = useRef(), menuButton = useRef(), menuSheet = useRef(), [menu, setMenu] = useState(false);
  const on = (h) => (h === '/' ? path === '/' : path.startsWith(h));
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!menu) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuSheet.current?.querySelector('a')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenu(false);
        menuButton.current?.focus();
      } else if (event.key === 'Tab') {
        const links = [...(menuSheet.current?.querySelectorAll('a[href]') || [])];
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
  }, [path]);
  return (<>
    <nav className="top" ref={top}>
      <Link className="brand" href="/" aria-label="Tuva Labs"><img className="logo" alt="Tuva Labs" src={LOGO_ON_LIGHT} /></Link>
      <div className="tl"><span className="pill" />{L.map(([h, l]) => <Link key={h} href={h} className={on(h) ? 'on' : ''}>{l}</Link>)}</div>
      <Link className="btn d gt" href="/contact">Get in Touch <Icon n="plane" /></Link>
    </nav>
    <Link className="mlogo" href="/" aria-label="Tuva Labs"><img className="logo" alt="Tuva Labs" src={path === '/' ? LOGO_ON_DARK : LOGO_ON_LIGHT} /></Link>
    <nav className="tabs" ref={bar}>
      <span className="pill" />{T.map(([h, l, i]) => <Link key={h} href={h} className={on(h) ? 'on' : ''}><i><Icon n={i} /></i>{l}</Link>)}
    </nav>
    <button ref={menuButton} className="menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} aria-controls="mobile-navigation" onClick={() => setMenu(!menu)}><Icon n={menu ? 'x' : 'menu'} /></button>
    <div className={'dim' + (menu ? ' o' : '')} onClick={() => { setMenu(false); menuButton.current?.focus(); }} />
    <div id="mobile-navigation" ref={menuSheet} className={'sheet' + (menu ? ' o' : '')} role="dialog" aria-modal={menu} aria-label="Site navigation" inert={!menu}>
      <div className="grab" />
      <div className="mlinks">
        {L.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}
        {[[SITE.github, 'GitHub'], [SITE.linkedin, 'LinkedIn'], [`mailto:${SITE.email}`, 'Email']].map(([h, l]) => <a key={l} href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noopener">{l}</a>)}
      </div>
    </div>
  </>);
}
