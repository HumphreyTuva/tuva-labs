'use client';

import { useEffect, useRef, useState } from 'react';
import CardCheckoutForm from '@/components/CardCheckoutForm';
import KenyanPhoneInput, { normalizeKenyanLocalPhone } from '@/components/KenyanPhoneInput';
import { readApiResponse } from '@/lib/read-api-response';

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
  const formRef = useRef(null);
  const [sheetDismissed, setSheetDismissed] = useState(false);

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
        const data = await readApiResponse(response);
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
    setToken('');
    setStatus('');
    setError('');
    setMessage('');
    setFailureReason('');
  }

  function changeAmount(value) {
    if (value !== amount) {
      setToken('');
      setStatus('');
      setMessage('');
      setError('');
      setFailureReason('');
    }
    setAmount(value);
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
    setSheetDismissed(false);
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
      const created = await readApiResponse(createResponse);
      if (!createResponse.ok) throw new Error(created.error || 'Unable to prepare this payment.');
      const pushResponse = await fetch(`/api/payments/${encodeURIComponent(created.token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, phone, amount_kes: Number(amount) }),
      });
      const pushed = await readApiResponse(pushResponse);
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
    <form ref={formRef} className="checkout-form" onSubmit={submit}>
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
          onChange={(event) => changeAmount(event.target.value.replace(/\D/g, '').slice(0, 7))}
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

      {method === 'mpesa' && !sheetDismissed && (busy || waiting || status === 'failed') && (
        <div className="mpesa-sheet-layer">
          <button className="mpesa-sheet-backdrop" type="button" aria-label="Close payment status" onClick={() => status === 'failed' && setSheetDismissed(true)} disabled={status !== 'failed'} />
          <section className={`mpesa-status-sheet${status === 'failed' ? ' is-failed' : ''}`} role="status" aria-live="polite" aria-label="M-Pesa payment status">
            <span className="mpesa-sheet-handle" aria-hidden="true" />
            {status === 'failed' ? (
              <>
                <button className="mpesa-sheet-close" type="button" aria-label="Close" onClick={() => setSheetDismissed(true)}>×</button>
                <div className="mpesa-sheet-card">
                  <span className="mpesa-sheet-symbol" aria-hidden="true">!</span>
                  <span><strong>Payment failed</strong><small>{failureReason || 'The transaction request was declined.'}</small></span>
                </div>
                <button className="mpesa-sheet-retry" type="button" onClick={() => formRef.current?.requestSubmit()}>Try again</button>
              </>
            ) : (
              <div className={`mpesa-sheet-card${waiting ? ' dispatched' : ''}`}>
                <span className="mpesa-sheet-spinner" aria-hidden="true" />
                <span><strong>{waiting ? 'STK push dispatched' : 'Initializing payment'}</strong><small>{waiting ? 'Please input your M-Pesa PIN on your phone screen.' : 'Setting up your secure M-Pesa payment…'}</small></span>
              </div>
            )}
          </section>
        </div>
      )}

      {token && ['paid', 'failed'].includes(status) && <button type="button" className="checkout-new" onClick={resetCheckout}>Make another payment</button>}
    </form>
  );
}

