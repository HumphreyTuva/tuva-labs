'use client';

import { useCallback, useEffect, useState } from 'react';
import CardCheckoutForm from '@/components/CardCheckoutForm';
import KenyanPhoneInput, { normalizeKenyanLocalPhone } from '@/components/KenyanPhoneInput';
import { readApiResponse } from '@/lib/read-api-response';

const money = (amount) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(amount);
const SAVED_MPESA_PHONE_KEY = 'tuva-mpesa-phone';

export default function PaymentCheckout({ token }) {
  const [invoice, setInvoice] = useState(null);
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState('mpesa');
  const [cardActive, setCardActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(SAVED_MPESA_PHONE_KEY);
      if (savedPhone) setPhone(normalizeKenyanLocalPhone(savedPhone));
    } catch { /* Browser storage may be unavailable; allow manual entry. */ }
  }, []);

  const refresh = useCallback(async (paystackReference = '') => {
    try {
      const query = paystackReference ? `?reference=${encodeURIComponent(paystackReference)}` : '';
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}${query}`, { cache: 'no-store' });
      const data = await readApiResponse(response);
      if (response.ok) {
        setInvoice(data);
        setLoadError('');
        if (data.active_method === 'card' || data.active_method === 'mpesa') {
          setMethod(data.active_method);
        }
        if (data.card_status === 'failed' && data.failure_reason) {
          setError(data.failure_reason);
        }
        if (data.phone) setPhone((current) => current || normalizeKenyanLocalPhone(data.phone));
        if (data.status === 'paid' && data.phone) {
          try { window.localStorage.setItem(SAVED_MPESA_PHONE_KEY, data.phone); } catch { /* Keep invoice status independent of storage. */ }
        }
        if (paystackReference && (data.status === 'paid' || data.status === 'failed' || data.card_status === 'failed')) {
          const url = new URL(window.location.href);
          url.searchParams.delete('reference');
          window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        }
      } else {
        setLoadError(data.error || 'This payment link is unavailable.');
      }
    } catch {
      setLoadError('Could not load this payment link. Check your internet connection and refresh.');
    }
  }, [token]);

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get('reference') || '';
    refresh(reference);
  }, [refresh]);

  useEffect(() => {
    if (
      cardActive ||
      !invoice ||
      !['pending', 'processing'].includes(invoice.status) ||
      (!message && !invoice.in_progress)
    ) return undefined;
    const timer = setInterval(() => refresh(), 4000);
    return () => clearInterval(timer);
  }, [cardActive, invoice, message, refresh]);

  function selectMethod(nextMethod) {
    setMethod(nextMethod);
    setError('');
    setMessage('');
  }

  async function copyReceipt() {
    if (!invoice?.receipt || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(invoice.receipt);
      setCopiedReceipt(true);
      window.setTimeout(() => setCopiedReceipt(false), 1800);
    } catch { setCopiedReceipt(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (method !== 'mpesa') return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, phone, amount_kes: Number(invoice.amount_kes) }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not start the M-Pesa payment.');
      setMessage(data.message);
      await refresh();
    } catch (err) {
      setError(err.message || 'Could not connect to the payment service.');
    } finally {
      setBusy(false);
    }
  }

  if (!invoice && loadError) {
    return <div className="pay-card"><h1>Payment link unavailable</h1><p role="alert">{loadError}</p></div>;
  }
  if (!invoice) return <div className="pay-card"><p>Loading secure checkout…</p></div>;

  const done = invoice.status === 'paid';
  const expired = invoice.expired;
  const failed = invoice.status === 'failed';
  const locked = busy || invoice.status === 'processing' || invoice.in_progress || cardActive;

  return (
    <div className="pay-card">
      <span className="pay-eyebrow">TUVA LABS · SECURE CHECKOUT</span>
      <h1>{done ? 'Payment received' : 'Complete your payment'}</h1>
      {!done && <p className="pay-description">{invoice.description}</p>}
      {!done && <p className="pay-amount">{money(invoice.amount_kes)}</p>}
      {done ? (
        <section className="payment-receipt" aria-label="Payment receipt">
          <div className="payment-receipt-head"><span className="payment-receipt-check" aria-hidden="true">✓</span><div><strong>Payment confirmed</strong><small>Thank you for your payment.</small></div></div>
          <strong className="payment-receipt-amount">{money(invoice.amount_kes)}</strong>
          <p className="payment-receipt-description">{invoice.description}</p>
          {invoice.receipt && <div className="payment-receipt-code"><span>Receipt reference</span><code>{invoice.receipt}</code><button type="button" onClick={copyReceipt}>{copiedReceipt ? 'Copied' : 'Copy'}</button></div>}
          {invoice.paid_at && <time className="payment-receipt-time" dateTime={invoice.paid_at}>{new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(invoice.paid_at))}</time>}
        </section>
      ) : expired ? (
        <p className="pay-error" role="alert">This payment link has expired. Contact TUVA LABS for a new link.</p>
      ) : (
        <form onSubmit={submit}>
          {failed && method === 'mpesa' && (
            <div className="pay-error" role="alert">
              The previous payment was not completed{invoice.failure_reason ? `: ${invoice.failure_reason}` : '.'} You can try again below.
            </div>
          )}
          {error && <p className="pay-error" role="alert">{error}</p>}
          <fieldset className="pay-methods">
            <legend>Choose payment method</legend>
            <label className="checkout-method-option">
              <input type="radio" name="pay-method" value="mpesa" checked={method === 'mpesa'} onChange={() => selectMethod('mpesa')} disabled={locked} />
              <span className="checkout-method-content">
                <img className="checkout-method-logo checkout-method-mpesa" src="/logo/M-PESA.png" alt="" />
                <span className="checkout-method-copy"><strong>Lipa na M-Pesa</strong></span>
              </span>
            </label>
            <label className="checkout-method-option">
              <input type="radio" name="pay-method" value="card" checked={method === 'card'} onChange={() => selectMethod('card')} disabled={locked} />
              <span className="checkout-method-content">
              <svg className="checkout-method-logo checkout-method-card-icon" viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="1.5" y="2.5" width="29" height="19" rx="3" />
                  <path d="M2 8h28M6 16h7" strokeLinecap="round" />
                </svg>
                <span className="checkout-method-copy"><strong>Pay by card</strong><small>Visa, Mastercard and more</small></span>
              </span>
            </label>
          </fieldset>

          {method === 'mpesa' && (
            <>
              <label htmlFor="pay-phone">Safaricom M-Pesa phone number</label>
              <KenyanPhoneInput id="pay-phone" value={phone} onChange={setPhone} disabled={locked} />
              <button className="btn p pay-submit" type="submit" disabled={locked}>
                {busy || invoice.status === 'processing'
                  ? 'Starting payment…'
                  : invoice.in_progress
                    ? 'Waiting for payment confirmation…'
                    : 'Pay with M-Pesa'}
              </button>
              {message && !invoice.in_progress && <p className="pay-success" role="status">{message}</p>}
              {invoice.in_progress && (
                <p className="checkout-waiting" role="status"><span className="checkout-spinner" aria-hidden="true" />Prompt sent to {phone ? `+254 ${phone.slice(0, 3)} ••• ${phone.slice(-3)}` : 'your phone'} — enter your M-Pesa PIN.</p>
              )}
            </>
          )}

          {method === 'card' && (
            invoice.card_in_progress && !cardActive ? (
              <p className="pay-hint" role="status">
                {invoice.card_message || 'A card payment is already in progress. Complete it in Paystack if it is still open, or check its status below.'}
              </p>
            ) : (
              <CardCheckoutForm
                token={token}
                amountKes={invoice.amount_kes}
                onStart={() => setCardActive(true)}
                onFailed={() => setCardActive(false)}
                onPaid={() => {
                  setCardActive(false);
                  refresh();
                }}
              />
            )
          )}
        </form>
      )}
      {!done && !expired && !cardActive && invoice.status === 'pending' && invoice.in_progress && (
        <button type="button" className="pay-refresh" onClick={() => refresh()}>Check payment status</button>
      )}
    </div>
  );
}

