'use client';

import { useEffect, useRef, useState } from 'react';
import CardCheckoutForm from '@/components/CardCheckoutForm';
import KenyanPhoneInput, { normalizeKenyanLocalPhone } from '@/components/KenyanPhoneInput';

const formatKes = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(value) || 0);
const SAVED_MPESA_PHONE_KEY = 'tuva-mpesa-phone';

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
  const amountInputRef = useRef(null);

  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(SAVED_MPESA_PHONE_KEY);
      if (savedPhone) setPhone(normalizeKenyanLocalPhone(savedPhone));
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
      <label htmlFor="quick-amount">Amount to pay</label>
      <div className="checkout-amount">
        <span>KES</span>
        <input
          id="quick-amount"
          ref={amountInputRef}
          inputMode="numeric"
          placeholder="0"
          type="text"
          value={amount}
          onChange={(event) => setAmount(event.target.value.replace(/\D/g, '').slice(0, 7))}
          required
          disabled={waiting || busy}
        />
      </div>

      <fieldset className="checkout-methods">
        <legend>Choose payment method</legend>
        <label className="checkout-method-option">
          <input type="radio" name="checkout-method" checked={method === 'mpesa'} onChange={() => selectMethod('mpesa')} disabled={waiting || busy} />
          <span className="checkout-method-content">
            <img className="checkout-method-logo checkout-method-mpesa" src="/logo/M-PESA.png" alt="" />
            <span className="checkout-method-copy"><strong>Lipa na M-Pesa</strong></span>
          </span>
        </label>
        <label className="checkout-method-option">
          <input type="radio" name="checkout-method" checked={method === 'card'} onChange={() => selectMethod('card')} disabled={waiting || busy} />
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
          <label htmlFor="quick-phone">Enter your phone number</label>
          <KenyanPhoneInput id="quick-phone" value={phone} onChange={setPhone} disabled={waiting || busy} />
        </>
      )}

      {method === 'mpesa' && (
        <>
          {error && <p className="checkout-error" role="alert">{error}</p>}
          {message && !waiting && (
            <p className={status === 'failed' ? 'checkout-error' : 'checkout-result'} role={status === 'failed' ? 'alert' : 'status'}>
              {status === 'paid'
                ? 'Payment received. Thank you!'
                : status === 'failed'
                  ? `Payment was not completed${failureReason ? `: ${failureReason}` : '.'}`
                  : message}
            </p>
          )}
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
          <p className="checkout-provider-note">Processed via Safaricom M-Pesa.</p>
          {waiting && <p className="checkout-waiting" role="status"><span className="checkout-spinner" aria-hidden="true" />Prompt sent to {phone ? `+254 ${phone.slice(0, 3)} ••• ${phone.slice(-3)}` : 'your phone'} — enter your M-Pesa PIN.</p>}
        </>
      )}

      {method === 'card' && (
        <CardCheckoutForm
          token={token}
          amountKes={amount}
          onInvalidAmount={() => {
            amountInputRef.current?.focus();
            amountInputRef.current?.reportValidity();
          }}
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

      {token && ['paid', 'failed'].includes(status) && <button type="button" className="checkout-new" onClick={resetCheckout}>Make another payment</button>}
    </form>
  );
}

