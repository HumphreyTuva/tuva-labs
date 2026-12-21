'use client';

import { useCallback, useEffect, useState } from 'react';
import CardCheckoutForm from '@/components/CardCheckoutForm';

const money = (amount) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(amount);
const SAVED_MPESA_PHONE_KEY = 'tuva-mpesa-phone';

function formatInvoicePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (/^254[17]\d{8}$/.test(digits)) return `0${digits.slice(3)}`;
  if (/^[17]\d{8}$/.test(digits)) return `0${digits}`;
  return String(value || '').trim();
}

export default function PaymentCheckout({ token }) {
  const [invoice, setInvoice] = useState(null);
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState('mpesa');
  const [cardActive, setCardActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(SAVED_MPESA_PHONE_KEY);
      if (savedPhone) setPhone(formatInvoicePhone(savedPhone));
    } catch { /* Browser storage may be unavailable; allow manual entry. */ }
  }, []);

  const refresh = useCallback(async (paystackReference = '') => {
    try {
      const query = paystackReference ? `?reference=${encodeURIComponent(paystackReference)}` : '';
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}${query}`, { cache: 'no-store' });
      const data = await response.json();
      if (response.ok) {
        setInvoice(data);
        setLoadError('');
        if (data.active_method === 'card' || data.active_method === 'mpesa') {
          setMethod(data.active_method);
        }
        if (data.card_status === 'failed' && data.failure_reason) {
          setError(data.failure_reason);
        }
        if (data.phone) setPhone((current) => current || formatInvoicePhone(data.phone));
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
        body: JSON.stringify({ method, phone }),
      });
      const data = await response.json();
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
      <p className="pay-description">{invoice.description}</p>
      <p className="pay-amount">{money(invoice.amount_kes)}</p>
      {done ? (
        <div className="pay-success" role="status">Payment confirmed{invoice.receipt ? ` · Receipt ${invoice.receipt}` : ''}. Thank you.</div>
      ) : expired ? (
        <p className="pay-error" role="alert">This payment link has expired. Contact TUVA LABS for a new link.</p>
      ) : (
        <form onSubmit={submit}>
          {failed && (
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
                <span className="checkout-method-copy"><strong>Lipa na M-Pesa</strong><small>Pay with M-Pesa</small></span>
              </span>
            </label>
            <label className="checkout-method-option">
              <input type="radio" name="pay-method" value="card" checked={method === 'card'} onChange={() => selectMethod('card')} disabled={locked} />
              <span className="checkout-method-content">
                <svg className="checkout-method-logo checkout-method-card-icon" viewBox="0 0 32 24" aria-hidden="true">
                  <rect x="1" y="2" width="30" height="20" rx="3" fill="currentColor" />
                  <path d="M1 7h30v4H1z" fill="#fff" />
                  <path d="M5 17h8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span className="checkout-method-copy"><strong>Pay by card</strong><small>Visa, Mastercard and more</small></span>
              </span>
            </label>
          </fieldset>

          {method === 'mpesa' && (
            <>
              <label htmlFor="pay-phone">Safaricom M-Pesa phone number</label>
              <input
                id="pay-phone"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                maxLength={18}
                disabled={locked}
              />
              <button className="btn p pay-submit" type="submit" disabled={locked}>
                {busy || invoice.status === 'processing'
                  ? 'Starting payment…'
                  : invoice.in_progress
                    ? 'Waiting for payment confirmation…'
                    : 'Pay with M-Pesa'}
              </button>
              {message && <p className="pay-success" role="status">{message}</p>}
              {!message && invoice.in_progress && (
                <p className="pay-hint" role="status">An M-Pesa request was sent. Check your phone and approve the prompt, then wait for the confirmation.</p>
              )}
              <p className="pay-hint">You’ll receive a payment prompt on your phone. Enter your M-Pesa PIN there to authorize the payment.</p>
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

