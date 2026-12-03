'use client';
import { useState } from 'react';
import Icon from './Icon';
const Q = ['What have you built?', 'Do you build mobile apps?', 'Can you integrate M-Pesa payments?', 'How do we start a project?'];
export default function AskSheet() {
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([]), [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  async function ask(text) {
    text = text.trim(); if (!text || busy) return;
    setMsgs((m) => [...m, { r: 'u', t: text }]); setQ(''); setBusy(true);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text }) });
      const j = await r.json();
      setMsgs((m) => [...m, { r: 'a', t: j.a }]);
    } catch { setMsgs((m) => [...m, { r: 'a', t: 'Something went wrong. Please try again.' }]); }
    setBusy(false);
  }
  return (<>
    <button className="ask" aria-label="Ask about my work" onClick={() => setOpen(true)}><Icon n="sparkles" /></button>
    <div className={'dim' + (open ? ' o' : '')} onClick={() => setOpen(false)} />
    <div className={'sheet' + (open ? ' o' : '')} role="dialog" aria-modal="true" aria-hidden={!open}>
      <div className="grab" /><h3>Ask about my work</h3><p>Answers come from my projects and experience.</p>
      <div className="msgs">{msgs.map((m, i) => <div key={i} className={'m ' + m.r}>{m.t}</div>)}{busy && <div className="m a">…</div>}</div>
      {!msgs.length && <div className="chips" style={{ marginTop: 0 }}>{Q.map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>}
      <form className="askrow" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question" maxLength={500} aria-label="Your question" />
        <button className="btn p" disabled={busy}>Send</button>
      </form>
    </div>
  </>);
}
