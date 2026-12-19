'use client';

import { useCallback, useEffect, useState } from 'react';
import CardCheckoutForm from '@/components/CardCheckoutForm';

const money = (amount) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(amount);
const SAVED_MPESA_PHONE_KEY = 'tuva-mpesa-phone';

export default function PaymentCheckout({ token }) {
  const [invoice, setInvoice] = useState(null);
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState('mpesa');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(SAVED_MPESA_PHONE_KEY);
      if (savedPhone) setPhone(savedPhone);
    } catch { /* Browser storage may be unavailable; allow manual entry. */ }
  }, []);
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
      const data = await response.json();
      if (response.ok) {
        setInvoice(data);
        if (data.phone) setPhone((current) => current || data.phone);
        if (data.status === 'paid' && data.phone) {
          try { window.localStorage.setItem(SAVED_MPESA_PHONE_KEY, data.phone); } catch { /* Keep invoice status independent of storage. */ }
        }
      }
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
    event.preventDefault();
    if (method !== 'mpesa') return;
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method, phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start the M-Pesa payment.');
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
              <label className="checkout-method-option"><input type="radio" name="pay-method" value="mpesa" checked={method === 'mpesa'} onChange={() => setMethod('mpesa')} />
                <span className="checkout-method-content"><img className="checkout-method-logo checkout-method-mpesa" src="/logo/M-PESA.png" alt="" />
                  <span className="checkout-method-copy"><strong>Lipa na M-Pesa</strong><small>Pay with M-Pesa</small></span></span>
              </label>
              <label className="checkout-method-option"><input type="radio" name="pay-method" value="card" checked={method === 'card'} onChange={() => setMethod('card')} />
                <span className="checkout-method-content"><svg className="checkout-method-logo checkout-method-card-icon" viewBox="0 0 32 24" aria-hidden="true"><rect x="1" y="2" width="30" height="20" rx="3" fill="currentColor"/><path d="M1 7h30v4H1z" fill="#fff"/><path d="M5 17h8" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>
                  <span className="checkout-method-copy"><strong>Pay by card</strong><small>Visa, Mastercard and more</small></span></span>
              </label>
            </fieldset>
            {method === 'mpesa' && <><label htmlFor="pay-phone">Safaricom M-Pesa phone number</label>
            <input id="pay-phone" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={18} />
            </>}
            {method === 'mpesa' && <button className="btn p pay-submit" type="submit" disabled={busy || invoice.status === 'processing' || invoice.in_progress}>{busy ? 'Starting payment…' : invoice.status === 'processing' ? 'Starting payment…' : invoice.in_progress ? 'Waiting for payment confirmation…' : 'Pay with M-Pesa'}</button>}
            {method === 'card' && <CardCheckoutForm token={token} amountKes={invoice.amount_kes} onPaid={refresh} />}
            {message && <p className="pay-success" role="status">{message}</p>}
            {!message && invoice.in_progress && <p className="pay-hint" role="status">An M-Pesa request was sent. Check your phone and approve the prompt, then wait for the confirmation.</p>}
            {error && <p className="pay-error" role="alert">{error}</p>}
            {method === 'mpesa' && <p className="pay-hint">You’ll receive a payment prompt on your phone. Enter your M-Pesa PIN there to authorize the payment.</p>}
          </form>}
    {!done && !expired && invoice.status === 'pending' && invoice.in_progress && <button type="button" className="pay-refresh" onClick={refresh}>Check payment status</button>}
  </div>;
}
