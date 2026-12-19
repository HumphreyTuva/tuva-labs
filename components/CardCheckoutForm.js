'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';

const formatKes = (value) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(value) || 0);
const SAVED_EMAIL_KEY = 'tuva-card-checkout-email';

export default function CardCheckoutForm({ token: initialToken, amountKes, onPaid, onStart }) {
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

  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem(SAVED_EMAIL_KEY);
      if (savedEmail) setEmail(savedEmail);
    } catch { /* Browser storage may be unavailable; email autofill still works. */ }
  }, []);

  useEffect(() => {
    setToken(initialToken || '');
    setReference('');
    setAccessCode('');
    setPopupOpen(false);
    setComplete(false);
    setError('');
    setNotice('');
  }, [initialToken]);

  function openPopup(code) {
    if (!window.PaystackPop) throw new Error('Paystack checkout is still loading. Try again in a moment.');
    new window.PaystackPop().resumeTransaction(code);
    setPopupOpen(true);
    setNotice('Complete the payment in Paystack’s secure checkout. We’ll confirm it here automatically.');
  }

  async function checkPaymentStatus() {
    if (!token || !reference) return;
    setChecking(true);
    setError('');
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not check the payment status.');
      if (data.status === 'paid' || data.card_status === 'success') {
        setComplete(true); setPopupOpen(false); setError(''); setNotice('Payment confirmed. Thank you.'); onPaid?.();
      } else if (data.card_status === 'failed') {
        setReference(''); setAccessCode(''); setPopupOpen(false);
        setError(data.failure_reason || 'Paystack did not approve this payment. You can try another card.');
        setNotice('');
      } else {
        setNotice(data.card_message || 'Paystack is still processing the payment. No payment is confirmed yet.');
      }
    } catch (err) { setError(err.message || 'Could not check the payment status.'); }
    finally { setChecking(false); }
  }

  useEffect(() => {
    if (!token || !reference || complete) return undefined;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const data = await response.json();
        if (!active || !response.ok) return;
        if (data.status === 'paid' || data.card_status === 'success') {
          setComplete(true); setPopupOpen(false); setError(''); setNotice('Payment confirmed. Thank you.'); onPaid?.();
        } else if (data.card_status === 'failed') {
          setReference(''); setAccessCode(''); setPopupOpen(false);
          setError(data.failure_reason || 'Paystack did not approve this payment. You can try another card.');
          setNotice('');
        } else if (data.card_message) setNotice(data.card_message);
      } catch { /* Retry status checks while the popup flow is active. */ }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [token, reference, complete]);

  async function startCheckout() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address for your receipt.'); return;
    }
    try { window.localStorage.setItem(SAVED_EMAIL_KEY, email.trim()); } catch { /* Keep checkout usable when storage is unavailable. */ }
    if (!popupReady) { setError('Paystack checkout is still loading. Try again in a moment.'); return; }
    if (accessCode) { openPopup(accessCode); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      let activeToken = token;
      if (!activeToken) {
        const createResponse = await fetch('/api/payments/quick', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount_kes: Number(amountKes), method: 'card', email: email.trim() }),
        });
        const created = await createResponse.json();
        if (!createResponse.ok) throw new Error(created.error || 'Could not prepare this payment.');
        activeToken = created.token;
        setToken(activeToken);
        onStart?.(activeToken);
      }
      const response = await fetch(`/api/payments/${encodeURIComponent(activeToken)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'card', card_step: 'initialize_popup', email: email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start Paystack checkout.');
      setReference(data.reference); setAccessCode(data.access_code);
      openPopup(data.access_code);
    } catch (err) { setError(err.message || 'Could not connect to Paystack.'); }
    finally { setBusy(false); }
  }

  return <div className="tuva-card-form">
    <Script src="https://js.paystack.co/v2/inline.js" strategy="afterInteractive" onReady={() => setPopupReady(true)} onError={() => setError('Could not load Paystack checkout. Refresh and try again.')} />
    <div className="tuva-card-title"><strong>Card payment</strong><span>Secure Paystack checkout</span></div>
    <label htmlFor="card-email">Email for your receipt</label>
    <input id="card-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={busy || Boolean(accessCode)} />
    <p className="tuva-card-hint">Paystack’s secure checkout will open over this page to collect your card details and handle any bank verification.</p>
    <div className="checkout-total"><span>TOTAL</span><strong>KES {formatKes(amountKes)}</strong></div>
    {error && <p className="checkout-error" role="alert">{error}</p>}
    {notice && <p className={complete ? 'checkout-result' : 'tuva-card-hint'} role={complete ? 'status' : 'status'}>{notice}</p>}
    {!complete && !reference
      ? <button className="checkout-pay" type="button" disabled={busy || !popupReady} onClick={startCheckout}>{busy ? 'Preparing secure checkout…' : `Continue to card payment · KES ${formatKes(amountKes)}`}</button>
      : !complete && <>
        <button className="checkout-pay" type="button" disabled={busy || checking} onClick={accessCode ? () => openPopup(accessCode) : startCheckout}>{popupOpen ? 'Open Paystack checkout again' : 'Continue secure card payment'}</button>
        <button className="checkout-new" type="button" disabled={checking} onClick={checkPaymentStatus}>{checking ? 'Checking payment…' : 'Check payment status'}</button>
      </>}
    <p className="tuva-card-secure">🔒 Card details are entered securely with Paystack and are not stored by TUVA LABS.</p>
  </div>;
}
