'use client';

import { useCallback, useEffect, useState } from 'react';

const money = (amount) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(amount);

export default function PaymentCheckout({ token }) {
  const [invoice, setInvoice] = useState(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [method, setMethod] = useState('mpesa');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
      const data = await response.json();
      if (response.ok) setInvoice(data);
      else setError(data.error || 'This payment link is unavailable.');
    } catch { setError('Could not load this payment link. Check your internet connection and refresh.'); }
  }, [token]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get('reference');
    if (!reference) return;
    fetch(`/api/payments/${encodeURIComponent(token)}?reference=${encodeURIComponent(reference)}`, { cache: 'no-store' })
      .then(() => refresh()).catch(() => {});
  }, [token, refresh]);
  useEffect(() => {
    if (!invoice || !['pending', 'processing'].includes(invoice.status) || (!message && !invoice.in_progress)) return undefined;
    const timer = setInterval(refresh, 4000);
    return () => clearInterval(timer);
  }, [invoice, message, refresh]);

  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method, phone, email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start the M-Pesa payment.');
      if (data.authorization_url) { window.location.assign(data.authorization_url); return; }
      setMessage(data.message); await refresh();
    } catch (err) { setError(err.message || 'Could not connect to the payment service.'); }
    finally { setBusy(false); }
  }

  if (!invoice && error) return <div className="pay-card"><h1>Payment link unavailable</h1><p role="alert">{error}</p></div>;
  if (!invoice) return <div className="pay-card"><p>Loading secure checkout…</p></div>;
  const done = invoice.status === 'paid';
  const expired = invoice.expired;
  const failed = invoice.status === 'failed';
  return <div className="pay-card">
    <span className="pay-eyebrow">TUVA LABS · SECURE CHECKOUT</span>
    <h1>{done ? 'Payment received' : 'Complete your payment'}</h1>
    <p className="pay-description">{invoice.description}</p>
    <p className="pay-amount">{money(invoice.amount_kes)}</p>
    {done ? <div className="pay-success" role="status">Payment confirmed{invoice.receipt ? ` · Receipt ${invoice.receipt}` : ''}. Thank you.</div>
      : expired ? <p className="pay-error" role="alert">This payment link has expired. Contact TUVA LABS for a new link.</p>
        : failed ? <div className="pay-error" role="alert">The previous payment was not completed. Refresh the page or contact TUVA LABS if you need help.</div>
          : <form onSubmit={submit}>
            <fieldset className="pay-methods"><legend>Choose payment method</legend>
              <label><input type="radio" name="pay-method" value="mpesa" checked={method === 'mpesa'} onChange={() => setMethod('mpesa')} /> Lipa na M-Pesa</label>
              <label><input type="radio" name="pay-method" value="card" checked={method === 'card'} onChange={() => setMethod('card')} /> Pay by card</label>
            </fieldset>
            {method === 'mpesa' ? <><label htmlFor="pay-phone">Safaricom M-Pesa phone number</label>
            <input id="pay-phone" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={18} />
            </> : <><label htmlFor="pay-email">Email address</label><input id="pay-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></>}
            <button className="btn p pay-submit" type="submit" disabled={busy || invoice.status === 'processing' || invoice.in_progress}>{busy ? 'Starting secure payment…' : invoice.status === 'processing' ? 'Starting payment…' : invoice.in_progress ? 'Waiting for payment confirmation…' : method === 'mpesa' ? 'Pay with M-Pesa' : 'Continue to card payment'}</button>
            {message && <p className="pay-success" role="status">{message}</p>}
            {!message && invoice.in_progress && <p className="pay-hint" role="status">An M-Pesa request was sent. Check your phone and approve the prompt, then wait for the confirmation.</p>}
            {error && <p className="pay-error" role="alert">{error}</p>}
            <p className="pay-hint">{method === 'mpesa' ? 'You’ll receive a payment prompt on your phone. Enter your M-Pesa PIN there to authorize the payment.' : 'Your card details are entered securely on Paystack.'}</p>
          </form>}
    {!done && !expired && invoice.status === 'pending' && invoice.in_progress && <button type="button" className="pay-refresh" onClick={refresh}>Check payment status</button>}
  </div>;
}
