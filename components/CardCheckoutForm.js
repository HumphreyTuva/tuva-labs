'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

const formatKes = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(value) || 0);
const SAVED_EMAIL_KEY = 'tuva-card-checkout-email';

export default function CardCheckoutForm({ token: initialToken, amountKes, onPaid, onStart, onFailed }) {
  const [token, setToken] = useState(initialToken || '');
  const [email, setEmail] = useState('');
  const [reference, setReference] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [popupReady, setPopupReady] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [complete, setComplete] = useState(false);

  const tokenRef = useRef(initialToken || '');
  const tokenAmountRef = useRef(null);
  const callbacksRef = useRef({ onPaid, onStart, onFailed });

  useEffect(() => {
    callbacksRef.current = { onPaid, onStart, onFailed };
  }, [onPaid, onStart, onFailed]);

  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem(SAVED_EMAIL_KEY);
      if (savedEmail) setEmail(savedEmail);
    } catch { /* Browser storage may be unavailable; email autofill still works. */ }
    if (typeof window !== 'undefined' && window.PaystackPop) setPopupReady(true);
  }, []);

  useEffect(() => {
    const nextToken = initialToken || '';
    if (nextToken && nextToken === tokenRef.current) return;
    tokenRef.current = nextToken;
    tokenAmountRef.current = null;
    setToken(nextToken);
    setReference('');
    setAccessCode('');
    setPopupOpen(false);
    setComplete(false);
    setError('');
    setNotice('');
  }, [initialToken]);

  const numericAmount = Number(amountKes);
  const isQuick = !initialToken;
  const validAmount = isQuick
    ? Number.isInteger(numericAmount) && numericAmount >= 1 && numericAmount <= 1000000
    : Number.isFinite(numericAmount) && numericAmount > 0;

  function openPopup(code) {
    try {
      if (!window.PaystackPop) throw new Error('Paystack checkout is still loading. Try again in a moment.');
      new window.PaystackPop().resumeTransaction(code);
      setPopupOpen(true);
      setError('');
      setNotice('Complete the payment in Paystack’s secure checkout. We’ll confirm it here automatically.');
    } catch (err) {
      setError(err.message || 'Could not open Paystack checkout. Refresh and try again.');
    }
  }

  function handleStatusData(data) {
    if (data.status === 'paid' || data.card_status === 'success') {
      setComplete(true);
      setPopupOpen(false);
      setError('');
      setNotice('Payment confirmed. Thank you.');
      callbacksRef.current.onPaid?.();
      return true;
    }
    if (data.card_status === 'failed' || data.status === 'failed') {
      const reason = data.failure_reason || 'Paystack did not approve this payment. You can try another card.';
      setReference('');
      setAccessCode('');
      setPopupOpen(false);
      setError(reason);
      setNotice('');
      callbacksRef.current.onFailed?.(reason);
      return true;
    }
    if (data.card_message) setNotice(data.card_message);
    return false;
  }

  async function checkPaymentStatus() {
    if (!token || !reference) return;
    setChecking(true);
    setError('');
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not check the payment status.');
      const resolved = handleStatusData(data);
      if (!resolved && !data.card_message) {
        setNotice('Paystack is still processing the payment. No payment is confirmed yet.');
      }
    } catch (err) {
      setError(err.message || 'Could not check the payment status.');
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (!token || !reference || complete) return undefined;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const data = await response.json();
        if (!active || !response.ok) return;
        handleStatusData(data);
      } catch { /* Retry status checks while the popup flow is active. */ }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [token, reference, complete]);

  async function startCheckout() {
    if (busy || complete) return;
    if (!validAmount) {
      setError(isQuick ? 'Enter a whole amount between KES 1 and KES 1,000,000.' : 'This invoice amount is invalid.');
      return;
    }
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address for your receipt.');
      return;
    }
    try { window.localStorage.setItem(SAVED_EMAIL_KEY, cleanEmail); } catch { /* Keep checkout usable when storage is unavailable. */ }
    if (!popupReady && !(typeof window !== 'undefined' && window.PaystackPop)) {
      setError('Paystack checkout is still loading. Try again in a moment.');
      return;
    }
    if (accessCode) {
      openPopup(accessCode);
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      let activeToken = tokenRef.current;
      const needsQuickToken = !activeToken || (isQuick && tokenAmountRef.current !== numericAmount);
      if (needsQuickToken) {
        const createResponse = await fetch('/api/payments/quick', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount_kes: numericAmount, method: 'card', email: cleanEmail }),
        });
        const created = await createResponse.json();
        if (!createResponse.ok) throw new Error(created.error || 'Could not prepare this payment.');
        activeToken = created.token;
        tokenRef.current = activeToken;
        tokenAmountRef.current = numericAmount;
        setToken(activeToken);
      }
      const response = await fetch(`/api/payments/${encodeURIComponent(activeToken)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'card', card_step: 'initialize_popup', email: cleanEmail }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start Paystack checkout.');
      setReference(data.reference);
      setAccessCode(data.access_code);
      callbacksRef.current.onStart?.(activeToken);
      openPopup(data.access_code);
    } catch (err) {
      setError(err.message || 'Could not connect to Paystack.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tuva-card-form">
      <Script
        src="https://js.paystack.co/v2/inline.js"
        strategy="afterInteractive"
        onReady={() => setPopupReady(true)}
        onError={() => setError('Could not load Paystack checkout. Refresh and try again.')}
      />
      <div className="tuva-card-title"><strong>Card payment</strong><span>Secure Paystack checkout</span></div>
      <label htmlFor="card-email">Email for your receipt</label>
      <input
        id="card-email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            startCheckout();
          }
        }}
        required
        disabled={busy || complete || Boolean(accessCode)}
      />
      <p className="tuva-card-hint">Paystack’s secure checkout will open over this page to collect your card details and handle any bank verification.</p>
      <div className="checkout-total"><span>TOTAL</span><strong>KES {formatKes(amountKes)}</strong></div>
      {error && <p className="checkout-error" role="alert">{error}</p>}
      {notice && <p className={complete ? 'checkout-result' : 'tuva-card-hint'} role="status">{notice}</p>}
      {!complete && !reference ? (
        <button className="checkout-pay" type="button" disabled={busy || !popupReady} onClick={startCheckout}>
          {busy
            ? 'Preparing secure checkout…'
            : numericAmount > 0
              ? `Continue to card payment · KES ${formatKes(amountKes)}`
              : 'Continue to card payment'}
        </button>
      ) : !complete && (
        <>
          <button className="checkout-pay" type="button" disabled={busy || checking} onClick={accessCode ? () => openPopup(accessCode) : startCheckout}>
            {popupOpen ? 'Open Paystack checkout again' : 'Continue secure card payment'}
          </button>
          <button className="checkout-new" type="button" disabled={checking} onClick={checkPaymentStatus}>
            {checking ? 'Checking payment…' : 'Check payment status'}
          </button>
        </>
      )}
      <p className="tuva-card-secure">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: '6px' }}>
          <rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        Card details are entered securely with Paystack and are not stored by TUVA LABS.
      </p>
    </div>
  );
}

