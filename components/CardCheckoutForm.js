'use client';

import { useEffect, useState } from 'react';

const challengeLabels = {
  send_pin: ['Card PIN', 'pin'], send_otp: ['Bank verification code', 'text'],
  send_phone: ['Phone number linked to the card', 'tel'], send_birthday: ['Cardholder birthday', 'date'],
  send_cvc: ['Card security code', 'password'],
};

export default function CardCheckoutForm({ token: initialToken, amountKes, onPaid, onStart }) {
  const [token, setToken] = useState(initialToken || '');
  const [email, setEmail] = useState('');
  const [holder, setHolder] = useState('');
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [challenge, setChallenge] = useState('');
  const [reference, setReference] = useState('');
  const [displayText, setDisplayText] = useState('');
  const [authUrl, setAuthUrl] = useState('');
  const [value, setValue] = useState('');
  const [address, setAddress] = useState({ street: '', city: '', state: '', zip_code: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingAt, setPendingAt] = useState(0);
  const [pendingReady, setPendingReady] = useState(false);

  useEffect(() => { setToken(initialToken || ''); }, [initialToken]);

  useEffect(() => {
    if (!pendingAt) { setPendingReady(false); return undefined; }
    const timer = setTimeout(() => setPendingReady(true), Math.max(0, 10000 - (Date.now() - pendingAt)));
    return () => clearTimeout(timer);
  }, [pendingAt]);

  useEffect(() => {
    if (!token || !['pending', 'open_url'].includes(challenge)) return undefined;
    let active = true;
    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/payments/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const data = await response.json();
        if (!active || !response.ok) return;
        if (data.status === 'paid' || data.card_status === 'success') {
          setNotice('Payment confirmed. Thank you.'); setError(''); setChallenge(''); onPaid?.();
        } else if (data.card_status === 'failed') {
          setError(data.failure_reason || 'Your bank did not approve the card payment. Check your details and try again.');
          setChallenge(''); setReference(''); setPendingAt(0);
        } else if (data.card_message) {
          setDisplayText(data.card_message);
        }
      } catch { /* Keep showing the pending state; the next poll will retry. */ }
    };
    checkStatus();
    const timer = setInterval(checkStatus, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [token, challenge]);

  async function send(step, extra = {}) {
    if (step === 'initial') {
      const cardDigits = number.replace(/\D/g, '');
      if (!email || !holder || cardDigits.length < 12 || !/^\d{2}\/\d{2}$/.test(expiry) || !/^\d{3,4}$/.test(cvv)) {
        setError('Complete your email and all card details before continuing.'); return;
      }
    }
    if (challengeLabels[step] && !value.trim()) { setError('Enter the requested verification value.'); return; }
    if (step === 'send_address' && Object.values(address).some((part) => !part.trim())) { setError('Complete all billing address fields.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      let activeToken = token;
      if (!activeToken) {
        const createResponse = await fetch('/api/payments/quick', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount_kes: Number(amountKes), method: 'card', email }),
        });
        const created = await createResponse.json();
        if (!createResponse.ok) throw new Error(created.error || 'Could not prepare this payment.');
        activeToken = created.token; setToken(activeToken); onStart?.(activeToken);
      }
      const response = await fetch(`/api/payments/${encodeURIComponent(activeToken)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(step === 'initial'
          ? { method: 'card', card_step: step, email, holder, card: { number, cvv, expiry_month: expiry.slice(0, 2), expiry_year: expiry.slice(3) } }
          : { method: 'card', card_step: step, reference, value, address, ...extra }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not process this card payment.');
      if (data.reference) setReference(data.reference);
      if (data.status === 'success') { setNotice('Payment confirmed. Thank you.'); setChallenge(''); onPaid?.(); return; }
      if (data.status === 'failed') { setChallenge(''); setReference(''); setError(data.message || 'This payment was not approved. Check your details and try again.'); return; }
      const next = ['send_pin', 'send_otp', 'send_phone', 'send_birthday', 'send_cvc', 'send_address', 'open_url', 'pending'].includes(data.status) ? data.status : 'pending';
      setChallenge(next); setDisplayText(data.display_text || ''); setAuthUrl(data.url || '');
      setPendingAt(next === 'pending' ? Date.now() : 0); setValue('');
    } catch (err) { setError(err.message || 'Could not connect to the payment service.'); }
    finally { setBusy(false); }
  }

  const challengeField = challengeLabels[challenge];
  const transactionNotCompleted = /transaction was not completed/i.test(displayText);
  return <div className="tuva-card-form">
    {!challenge && <div className="tuva-card-title"><strong>Card payment</strong><span>Secure checkout</span></div>}
    {!challenge ? <>
      <label htmlFor="card-email">Email for your receipt</label>
      <input id="card-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={busy} />
      <label htmlFor="card-holder">Cardholder name</label>
      <input id="card-holder" autoComplete="cc-name" placeholder="Name on card" value={holder} onChange={(event) => setHolder(event.target.value)} required disabled={busy} />
      <label htmlFor="card-number">Card number</label>
      <div className="tuva-card-number"><input id="card-number" inputMode="numeric" autoComplete="cc-number" maxLength={23} placeholder="1234 5678 9012 3456" value={number} onChange={(event) => setNumber(event.target.value.replace(/[^\d ]/g, '').slice(0, 23))} required disabled={busy} /><span>VISA · Mastercard · AMEX</span></div>
      <div className="tuva-card-row"><div><label htmlFor="card-expiry">Expiry date</label><input id="card-expiry" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" maxLength={5} value={expiry} onChange={(event) => { const digits = event.target.value.replace(/\D/g, '').slice(0, 4); setExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits); }} required disabled={busy} /></div><div><label htmlFor="card-cvv">Security code</label><input id="card-cvv" inputMode="numeric" autoComplete="cc-csc" type="password" maxLength={4} placeholder="CVV" value={cvv} onChange={(event) => setCvv(event.target.value.replace(/\D/g, '').slice(0, 4))} required disabled={busy} /></div></div>
    </> : challengeField ? <>
      <h3>Verify your card</h3><p className="tuva-card-hint">{displayText || 'Your bank needs one more step to authorize this payment.'}</p>
      <label htmlFor="card-challenge">{challengeField[0]}</label><input id="card-challenge" type={challengeField[1]} autoComplete="one-time-code" value={value} onChange={(event) => setValue(event.target.value)} required disabled={busy} />
    </> : challenge === 'send_address' ? <>
      <h3>Billing address</h3><p className="tuva-card-hint">{displayText || 'Your bank needs your billing address to verify this card.'}</p>
      {['street', 'city', 'state', 'zip_code'].map((field) => <label key={field}>{field === 'zip_code' ? 'Postal code' : field[0].toUpperCase() + field.slice(1)}<input required value={address[field]} onChange={(event) => setAddress({ ...address, [field]: event.target.value })} /></label>)}
    </> : challenge === 'open_url' || authUrl ? <>
      <h3>Bank verification</h3><p className="tuva-card-hint">Complete the secure verification with your bank, then return here to check the payment.</p>
      {authUrl && <a className="tuva-card-auth-link" href={authUrl} target="_blank" rel="noreferrer">Continue bank verification ↗</a>}
    </> : <>
      <h3>{transactionNotCompleted ? 'Payment not confirmed' : 'Confirming your payment'}</h3>
      <p className={transactionNotCompleted ? 'checkout-error' : 'tuva-card-hint'} role={transactionNotCompleted ? 'alert' : 'status'}>
        {transactionNotCompleted
          ? 'Paystack reported that the transaction was not completed. No successful payment has been verified. Check the status again, or make another payment if you did not complete bank verification.'
          : displayText || 'Your bank is processing the payment. This can take a few moments.'}
      </p>
    </>}
    <div className="checkout-total"><span>TOTAL</span><strong>KES {new Intl.NumberFormat('en-KE').format(Number(amountKes) || 0)}</strong></div>
    {error && <p className="checkout-error" role="alert">{error}</p>}{notice && <p className="checkout-result" role="status">{notice}</p>}
    {challenge === 'pending' || challenge === 'open_url'
      ? <button className="checkout-pay" type="button" disabled={busy || (challenge === 'pending' && !pendingReady)} onClick={() => send('verify')}>{busy ? 'Checking payment…' : challenge === 'pending' && !pendingReady ? 'Waiting for bank confirmation…' : 'Check payment status'}</button>
      : <button className="checkout-pay" type="button" disabled={busy || Boolean(notice)} onClick={() => challenge ? send(challenge) : send('initial')}>{busy ? 'Processing securely…' : challenge ? 'Continue verification' : `Pay KES ${new Intl.NumberFormat('en-KE').format(Number(amountKes) || 0)}`}</button>}
    <p className="tuva-card-secure">🔒 Card details are sent securely to Paystack and are not stored by TUVA LABS.</p>
  </div>;
}
