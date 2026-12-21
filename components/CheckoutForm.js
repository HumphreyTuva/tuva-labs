'use client';

import { useEffect, useState } from 'react';
import CardCheckoutForm from '@/components/CardCheckoutForm';

const formatKes = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(value) || 0);
const SAVED_MPESA_PHONE_KEY = 'tuva-mpesa-phone';

function formatLocalPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (/^254[17]\d{8}$/.test(digits)) return digits.slice(3);
  if (/^0[17]\d{8}$/.test(digits)) return digits.slice(1);
  return String(value || '').trim();
}

export default function CheckoutForm() {
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState('mpesa');
  const [amount, setAmount] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [failureReason, setFailureReason] = useState('');

  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(SAVED_MPESA_PHONE_KEY);
      if (savedPhone) setPhone(formatLocalPhone(savedPhone));
    } catch { /* Browser storage may be unavailable; allow manual entry. */ }
  }, []);

  useEffect(() => {
    if (!token || method !== 'mpesa' || status === 'paid' || status === 'failed') return undefined;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const data = await response.json();
        if (active && response.ok) {
          setStatus(data.status);
          setFailureReason(data.failure_reason || '');
          if (data.status === 'paid' && phone.trim()) {
            try { window.localStorage.setItem(SAVED_MPESA_PHONE_KEY, phone.trim()); } catch { /* Keep payment confirmation independent of storage. */ }
          }
        }
      } catch {}
    };
    poll();
    const timer = setInterval(poll, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [token, method, status, phone]);

  function selectMethod(nextMethod) {
    setMethod(nextMethod);
    setError('');
    setMessage('');
    setFailureReason('');
  }

  function resetCheckout() {
    setToken('');
    setStatus('');
    setMessage('');
    setError('');
    setFailureReason('');
    setPhone('');
    setAmount('');
  }

  async function submit(event) {
    event.preventDefault();
    if (method !== 'mpesa') return;
    setBusy(true);
    setError('');
    setMessage('');
    setStatus('');
    setFailureReason('');
    setToken('');
    try {
      const createResponse = await fetch('/api/payments/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_kes: Number(amount), method, phone }),
      });
      const created = await createResponse.json();
      if (!createResponse.ok) throw new Error(created.error || 'Unable to prepare this payment.');
      const pushResponse = await fetch(`/api/payments/${encodeURIComponent(created.token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, phone }),
      });
      const pushed = await pushResponse.json();
      if (!pushResponse.ok) throw new Error(pushed.error || 'Unable to send the M-Pesa prompt.');
      setToken(created.token);
      setStatus('pending');
      setMessage(pushed.message);
    } catch (err) {
      setError(err.message || 'Could not connect to M-Pesa.');
    } finally {
      setBusy(false);
    }
  }

  const waiting = Boolean(token) && ['pending', 'processing'].includes(status);
  const numericAmount = Number(amount);

  return (
    <form className="checkout-form" onSubmit={submit}>
      <fieldset className="checkout-methods">
        <legend>Choose payment method</legend>
        <label className="checkout-method-option">
          <input type="radio" name="checkout-method" checked={method === 'mpesa'} onChange={() => selectMethod('mpesa')} disabled={waiting || busy} />
          <span className="checkout-method-content">
            <img className="checkout-method-logo checkout-method-mpesa" src="/logo/M-PESA.png" alt="" />
            <span className="checkout-method-copy"><strong>Lipa na M-Pesa</strong><small>Pay with M-Pesa</small></span>
          </span>
        </label>
        <label className="checkout-method-option">
          <input type="radio" name="checkout-method" checked={method === 'card'} onChange={() => selectMethod('card')} disabled={waiting || busy} />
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
          <label htmlFor="quick-phone">Enter your phone number</label>
          <div className="checkout-phone">
            <span className="country-code">
              <svg className="kenya-flag" viewBox="0 0 24 16" aria-hidden="true">
                <rect width="24" height="16" rx="1.5" fill="#fff" />
                <path fill="#111" d="M0 1h24v4H0z" />
                <path fill="#b21f32" d="M0 6h24v4H0z" />
                <path fill="#176b3a" d="M0 11h24v4H0z" />
                <path fill="#fff" d="M0 5h24v1H0zm0 4h24v1H0z" />
              </svg>
              <span>+254</span>
              <svg className="country-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <input
              id="quick-phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="712 345 678"
              maxLength={18}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
              disabled={waiting || busy}
            />
          </div>
        </>
      )}

      <label htmlFor="quick-amount">Amount to pay</label>
      <div className="checkout-amount">
        <span>KES</span>
        <input
          id="quick-amount"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0"
          min="1"
          max="1000000"
          step="1"
          type="number"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
          disabled={waiting || busy}
        />
      </div>

      {method === 'mpesa' && (
        <>
          <p className="checkout-note">You will receive an M-Pesa prompt on your phone.</p>
          <div className="checkout-security">
            <span className="checkout-lock" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M12 14v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <div><strong>100% Secure</strong><small>Your payment is processed securely through Safaricom.</small></div>
          </div>
          {error && <p className="checkout-error" role="alert">{error}</p>}
          {message && (
            <p className={status === 'failed' ? 'checkout-error' : 'checkout-result'} role={status === 'failed' ? 'alert' : 'status'}>
              {status === 'paid'
                ? 'Payment received. Thank you!'
                : status === 'failed'
                  ? `Payment was not completed${failureReason ? `: ${failureReason}` : '.'}`
                  : message}
            </p>
          )}
          <div className="checkout-total"><span>TOTAL</span><strong>KES {formatKes(amount)}</strong></div>
          <button className="checkout-pay" type="submit" disabled={busy || waiting || status === 'paid'}>
            {busy
              ? 'Starting secure payment…'
              : waiting
                ? 'Waiting for payment confirmation…'
                : status === 'paid'
                  ? 'Payment received'
                  : numericAmount > 0
                    ? `Pay KES ${formatKes(amount)}`
                    : 'Pay with M-Pesa'}
          </button>
        </>
      )}

      {method === 'card' && (
        <CardCheckoutForm
          token={token}
          amountKes={amount}
          onStart={(newToken) => {
            setToken(newToken);
            setStatus('processing');
            setMessage('');
            setError('');
            setFailureReason('');
          }}
          onFailed={(reason) => {
            setStatus('failed');
            setFailureReason(reason || '');
            setMessage('');
          }}
          onPaid={() => {
            setStatus('paid');
            setMessage('');
          }}
        />
      )}

      {token && <button type="button" className="checkout-new" onClick={resetCheckout}>Make another payment</button>}
    </form>
  );
}

