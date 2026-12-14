'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Icon from './Icon';
const Q = ['What have you built?', 'Do you build mobile apps?', 'Can you integrate M-Pesa payments?', 'How do we start a project?'];
export default function AskSheet({ aiAvailable = false }) {
  const path = usePathname();
  const sheet = useRef(null), returnFocus = useRef(null), messagesEnd = useRef(null);
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([]), [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  const show = (event) => { returnFocus.current = event.currentTarget; setOpen(true); };
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheet.current?.querySelector('input')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        returnFocus.current?.focus();
      } else if (event.key === 'Tab') {
        const controls = [...(sheet.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]') || [])].filter((node) => node.getClientRects().length);
        if (!controls.length) return;
        if (!sheet.current?.contains(document.activeElement)) {
          event.preventDefault();
          controls[event.shiftKey ? controls.length - 1 : 0].focus();
        } else if (event.shiftKey && document.activeElement === controls[0]) {
          event.preventDefault();
          controls[controls.length - 1].focus();
        } else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) {
          event.preventDefault();
          controls[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      returnFocus.current?.focus();
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    messagesEnd.current?.scrollIntoView({ behavior: busy ? 'auto' : 'smooth', block: 'end' });
  }, [msgs, busy, open]);
  async function ask(text) {
    text = text.trim(); if (!text) return;
    if (/\b(?:clear|delete|erase|reset|start over|start fresh)\b.*\b(?:chat|chats|conversation|history)\b|\b(?:new chat|new conversation)\b/i.test(text)) {
      setMsgs([]);
      setQ('');
      return;
    }
    if (busy) return;
    const history = msgs.slice(-12).filter((message) => message.t.trim()).map((message) => ({ role: message.r === 'u' ? 'user' : 'model', text: message.t }));
    setMsgs((m) => [...m, { r: 'u', t: text }, { r: 'a', t: '' }]); setQ(''); setBusy(true);
    const setAnswer = (answer, append = false) => setMsgs((m) => m.map((item, i) => i === m.length - 1 ? { ...item, t: append ? item.t + answer : answer } : item));
    try {
      let response;
      try { response = await fetch('/api/ask/stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text, history }) }); } catch {}
      let received = false;
      if (response?.ok && response.body) {
        try {
          const reader = response.body.getReader(), decoder = new TextDecoder();
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            if (chunk) { received = true; setAnswer(chunk, true); }
          }
          const finalChunk = decoder.decode();
          if (finalChunk) { received = true; setAnswer(finalChunk, true); }
        } catch {}
      }
      if (received) return;
      if (response?.status === 429) {
        const result = await response.json().catch(() => ({}));
        setAnswer(result.error || 'You have reached the chat limit. Please try again in a few minutes.');
        return;
      }
      try {
        const response = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text, history }) });
        const result = await response.json();
        setAnswer(result.a || 'I could not answer that just now. Please try again.');
      } catch { setAnswer('Something went wrong. Please try again.'); }
    } finally { setBusy(false); }
  }
  return (<>
    {path === '/' ? <div className="home-actions" aria-label="Quick actions">
      {aiAvailable && <button className="home-chat" aria-label="Ask AI about my work" onClick={show}><Icon n="chat" /><span>Ask AI</span></button>}
      <Link className="home-project" href="/contact">Start a Project <Icon n="arrow" /></Link>
    </div> : null}
    {aiAvailable && <button className={'ask' + (path === '/' ? ' ask-home' : '')} aria-label="Ask AI about my work" onClick={show}><Icon n="chat" /><span>Ask AI</span></button>}
    <div className={'dim' + (open ? ' o' : '')} onClick={() => setOpen(false)} />
    <div ref={sheet} className={'sheet' + (open ? ' o' : '')} role="dialog" aria-modal={open} aria-label="Ask about my work" inert={!open}>
      <div className="grab" /><h3>Ask about my work</h3><p>Answers come from my projects, services and experience.</p>
      <div className="msgs" aria-live="polite" aria-relevant="additions text">{msgs.map((m, i) => <div key={i} className={'m ' + m.r} role={m.r === 'a' && busy && i === msgs.length - 1 ? 'status' : undefined}>{m.t || (m.r === 'a' && busy && i === msgs.length - 1 ? <><span>Thinking</span><span className="typing-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></> : null)}</div>)}<div ref={messagesEnd} /></div>
      {!msgs.length && <div className="chips" style={{ marginTop: 0 }}>{Q.map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>}
      <form className="askrow" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question" maxLength={500} aria-label="Your question" />
        <button className="btn p" disabled={busy}>Send</button>
      </form>
    </div>
  </>);
}
