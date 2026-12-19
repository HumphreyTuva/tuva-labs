'use client';

import { useEffect, useState } from 'react';

const formatKes = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(value) || 0);

export default function CheckoutForm() {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [method, setMethod] = useState('mpesa');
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
        body: JSON.stringify({ amount_kes: Number(amount), method, phone, email }),
      });
      const created = await createResponse.json();
      if (!createResponse.ok) throw new Error(created.error || 'Unable to prepare this payment.');
      const pushResponse = await fetch(`/api/payments/${encodeURIComponent(created.token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method, phone, email }),
      });
      const pushed = await pushResponse.json();
      if (!pushResponse.ok) throw new Error(pushed.error || 'Unable to send the M-Pesa prompt.');
      if (pushed.authorization_url) { window.location.assign(pushed.authorization_url); return; }
      setToken(created.token);
      setMessage(pushed.message);
    } catch (err) { setError(err.message || 'Could not connect to M-Pesa.'); }
    finally { setBusy(false); }
  }

  const waiting = Boolean(token) && ['pending', 'processing'].includes(status);
  return <>
    <form className="checkout-form" onSubmit={submit}>
      <fieldset className="checkout-methods"><legend>Choose payment method</legend>
        <label><input type="radio" name="checkout-method" checked={method === 'mpesa'} onChange={() => setMethod('mpesa')} disabled={waiting || busy} /> Lipa na M-Pesa</label>
        <label><input type="radio" name="checkout-method" checked={method === 'card'} onChange={() => setMethod('card')} disabled={waiting || busy} /> Pay by card</label>
      </fieldset>
      {method === 'mpesa' ? <>
      <label htmlFor="quick-phone">Enter your phone number</label>
      <div className="checkout-phone"><span className="country-code"><svg className="kenya-flag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="1.5" fill="#fff"/><path fill="#111" d="M0 1h24v4H0z"/><path fill="#b21f32" d="M0 6h24v4H0z"/><path fill="#176b3a" d="M0 11h24v4H0z"/><path fill="#fff" d="M0 5h24v1H0zm0 4h24v1H0z"/></svg><span>+254</span><svg className="country-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
        <input id="quick-phone" inputMode="tel" autoComplete="tel" placeholder="712 345 678" maxLength={18} value={phone} onChange={(event) => setPhone(event.target.value)} required disabled={waiting || busy} />
      </div></> : <><label htmlFor="quick-email">Email address</label><input className="checkout-email" id="quick-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={waiting || busy} /></>}
      <label htmlFor="quick-amount">Amount to pay</label>
      <div className="checkout-amount"><span>KES</span><input id="quick-amount" inputMode="numeric" pattern="[0-9]*" placeholder="0" min="1" max="1000000" step="1" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} required disabled={waiting || busy} /></div>
      <p className="checkout-note">{method === 'mpesa' ? 'You will receive an M-Pesa prompt on your phone.' : 'Your card details are entered securely on Paystack.'}</p>
      <div className="checkout-security"><span className="checkout-lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.8"/><path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M12 14v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></span><div><strong>100% Secure</strong><small>{method === 'mpesa' ? 'Your payment is processed securely through Safaricom.' : 'Your card payment is processed securely through Paystack.'}</small></div></div>
      {error && <p className="checkout-error" role="alert">{error}</p>}
      {message && <p className={status === 'failed' ? 'checkout-error' : 'checkout-result'} role={status === 'failed' ? 'alert' : 'status'}>{status === 'paid' ? 'Payment received. Thank you!' : status === 'failed' ? `Payment was not completed${failureReason ? `: ${failureReason}` : '.'}` : message}</p>}
      <div className="checkout-total"><span>TOTAL</span><strong>KES {formatKes(amount)}</strong></div>
      <button className="checkout-pay" type="submit" disabled={busy || waiting || status === 'paid'}>
        {busy ? 'Starting secure payment…' : waiting ? 'Waiting for payment confirmation…' : status === 'paid' ? 'Payment received' : method === 'mpesa' ? `Pay KES ${formatKes(amount)}` : 'Continue to card payment'}
      </button>
      {token && <button type="button" className="checkout-new" onClick={() => { setToken(''); setStatus(''); setMessage(''); setError(''); setPhone(''); setAmount(''); }}>Make another payment</button>}
    </form>
  </>;
}
