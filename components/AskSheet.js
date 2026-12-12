'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Icon from './Icon';
const Q = ['What have you built?', 'Do you build mobile apps?', 'Can you integrate M-Pesa payments?', 'How do we start a project?'];
export default function AskSheet({ aiAvailable = false }) {
  const path = usePathname();
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([]), [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  async function ask(text) {
    text = text.trim(); if (!text || busy) return;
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
      if (response && ![404, 405, 501].includes(response.status)) {
        setAnswer('The AI assistant is temporarily unavailable. Please try again later.');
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
      {aiAvailable && <button className="home-chat" aria-label="Open AI chat" onClick={() => setOpen(true)}><Icon n="chat" /></button>}
      <Link className="home-project" href="/contact">Start a Project <Icon n="arrow" /></Link>
    </div> : null}
    {aiAvailable && <button className="ask" aria-label="Open AI chat" onClick={() => setOpen(true)}><Icon n="chat" /></button>}
    <div className={'dim' + (open ? ' o' : '')} onClick={() => setOpen(false)} />
    <div className={'sheet' + (open ? ' o' : '')} role="dialog" aria-modal="true" aria-hidden={!open}>
      <div className="grab" /><h3>Ask about my work</h3><p>Answers come from my projects, services and experience.</p>
      <div className="msgs">{msgs.map((m, i) => <div key={i} className={'m ' + m.r}>{m.t}</div>)}{busy && <div className="m a">…</div>}</div>
      {!msgs.length && <div className="chips" style={{ marginTop: 0 }}>{Q.map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>}
      <form className="askrow" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question" maxLength={500} aria-label="Your question" />
        <button className="btn p" disabled={busy}>Send</button>
      </form>
    </div>
  </>);
}
