'use client';

import { useEffect, useState } from 'react';

const formatKes = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(value) || 0);

export default function CheckoutForm() {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [failureReason, setFailureReason] = useState('');

  useEffect(() => {
    if (!token || status === 'paid' || status === 'failed') return undefined;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const data = await response.json();
        if (active && response.ok) { setStatus(data.status); setFailureReason(data.failure_reason || ''); }
      } catch {}
    };
    poll();
    const timer = setInterval(poll, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [token, status]);

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage(''); setStatus(''); setToken('');
    try {
      const createResponse = await fetch('/api/payments/quick', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_kes: Number(amount), phone }),
      });
      const created = await createResponse.json();
      if (!createResponse.ok) throw new Error(created.error || 'Unable to prepare this payment.');
      const pushResponse = await fetch(`/api/payments/${encodeURIComponent(created.token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }),
      });
      const pushed = await pushResponse.json();
      if (!pushResponse.ok) throw new Error(pushed.error || 'Unable to send the M-Pesa prompt.');
      setToken(created.token);
      setMessage(pushed.message);
    } catch (err) { setError(err.message || 'Could not connect to M-Pesa.'); }
    finally { setBusy(false); }
  }

  const waiting = Boolean(token) && ['pending', 'processing'].includes(status);
  return <>
    <form className="checkout-form" onSubmit={submit}>
      <label htmlFor="quick-phone">Enter your phone number</label>
      <div className="checkout-phone"><span className="country-code"><svg className="kenya-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="1.5" fill="#fff"/><path fill="#111" d="M0 1h24v4H0z"/><path fill="#b21f32" d="M0 6h24v4H0z"/><path fill="#176b3a" d="M0 11h24v4H0z"/><path fill="#fff" d="M0 5h24v1H0zm0 4h24v1H0z"/><path d="M12 4.7c-3.5 2-3.5 4.6 0 6.6 3.5-2 3.5-4.6 0-6.6Z" fill="#fff"/><path d="M12 5.4c-2.6 1.7-2.6 3.5 0 5.2 2.6-1.7 2.6-3.5 0-5.2Z" fill="#b21f32"/><path d="M12 5.8v4.4" stroke="#111" strokeWidth="1.3"/><path d="m10.4 6.6 3.2 2.8m0-2.8-3.2 2.8" stroke="#fff" strokeWidth=".6"/></svg><span>+254</span><svg className="country-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
        <input id="quick-phone" inputMode="tel" autoComplete="tel" placeholder="712 345 678" maxLength={18} value={phone} onChange={(event) => setPhone(event.target.value)} required disabled={waiting || busy} />
      </div>
      <label htmlFor="quick-amount">Amount to pay</label>
      <div className="checkout-amount"><span>KES</span><input id="quick-amount" inputMode="numeric" pattern="[0-9]*" placeholder="0" min="1" max="1000000" step="1" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} required disabled={waiting || busy} /></div>
      <p className="checkout-note">You will receive an M-Pesa prompt on your phone.</p>
      <div className="checkout-security"><span className="checkout-lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.8"/><path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M12 14v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></span><div><strong>100% Secure</strong><small>Your payment is processed securely through Safaricom.</small></div></div>
      {error && <p className="checkout-error" role="alert">{error}</p>}
      {message && <p className={status === 'failed' ? 'checkout-error' : 'checkout-result'} role={status === 'failed' ? 'alert' : 'status'}>{status === 'paid' ? 'Payment received. Thank you!' : status === 'failed' ? `Payment was not completed${failureReason ? `: ${failureReason}` : '.'}` : message}</p>}
      <div className="checkout-total"><span>TOTAL</span><strong>KES {formatKes(amount)}</strong></div>
      <button className="checkout-pay" type="submit" disabled={busy || waiting || status === 'paid'}>
        {busy ? 'Sending request…' : waiting ? 'Waiting for M-Pesa confirmation…' : status === 'paid' ? 'Payment received' : `Pay KES ${formatKes(amount)}`}
      </button>
      {token && <button type="button" className="checkout-new" onClick={() => { setToken(''); setStatus(''); setMessage(''); setError(''); setPhone(''); setAmount(''); }}>Make another payment</button>}
    </form>
  </>;
}
