import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { admin } from '@/lib/supabase';
import { hashCheckoutToken, normalizePhone, darajaConfigured, getDarajaAccessToken, darajaTimestamp, darajaBaseUrl } from '@/lib/mpesa';

export const runtime = 'nodejs';

async function findInvoice(token) {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token || '') || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { data } = await admin().from('payment_invoices').select('id,amount_kes,description,status,phone,checkout_request_id,card_reference,expires_at,mpesa_receipt,result_description')
    .eq('token_hash', hashCheckoutToken(token)).maybeSingle();
  return data;
}

export async function GET(_request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });
  const requestUrl = new URL(_request.url);
  const reference = requestUrl.searchParams.get('reference');
  let cardStatus = null;
  let cardFailure = null;
  let cardMessage = null;
  const activeCardReference = reference && reference === invoice.card_reference ? reference : invoice.card_reference;
  if (activeCardReference && invoice.status !== 'paid' && process.env.PAYSTACK_SECRET_KEY) {
    try {
      const verified = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(activeCardReference)}`, {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store',
      });
      const result = await verified.json();
      if (verified.ok && result.status && result.data?.status === 'success' && result.data?.currency === 'KES' && result.data?.amount === invoice.amount_kes * 100) {
        await admin().from('payment_invoices').update({ status: 'paid', paid_at: new Date().toISOString() })
          .eq('id', invoice.id).eq('status', 'pending').eq('card_reference', activeCardReference);
        cardStatus = 'success';
      } else if (verified.ok && ['failed', 'abandoned', 'reversed'].includes(result.data?.status)) {
        cardStatus = 'failed';
        cardFailure = result.data?.gateway_response || result.data?.message || 'Your bank did not approve the card payment.';
        await admin().from('payment_invoices').update({ card_reference: null, result_description: String(cardFailure).slice(0, 500) })
          .eq('id', invoice.id).eq('status', 'pending').eq('card_reference', activeCardReference);
      } else if (verified.ok && result.status) {
        cardStatus = result.data?.status || 'pending';
        cardMessage = result.data?.gateway_response || 'Paystack has not confirmed the transaction yet.';
      } else {
        cardStatus = 'pending';
        cardMessage = result.message || 'Paystack has not returned a transaction result yet.';
        console.warn('[payments/card] verification inconclusive', { httpStatus: verified.status, providerMessage: result.message || 'No provider message' });
      }
    } catch (error) {
      cardStatus = 'pending';
      cardMessage = 'Could not reach Paystack to confirm this payment. We will keep checking.';
      console.error('[payments/card] verification failed', { message: error?.message });
    }
  }
  const { data: current } = await admin().from('payment_invoices').select('status,phone,mpesa_receipt,checkout_request_id,card_reference,expires_at,result_description').eq('id', invoice.id).maybeSingle();
  const currentStatus = current?.status || invoice.status;
  return NextResponse.json({ amount_kes: invoice.amount_kes, description: invoice.description, status: currentStatus, phone: current?.phone || invoice.phone || null,
    in_progress: Boolean(current?.checkout_request_id) || Boolean(current?.card_reference),
    card_status: cardStatus || (currentStatus === 'paid' && current?.card_reference ? 'success' : null),
    card_message: cardMessage,
    failure_reason: cardFailure || (currentStatus === 'failed' ? current.result_description : null),
    receipt: current?.status === 'paid' ? current.mpesa_receipt : null, expired: new Date(current?.expires_at || invoice.expires_at) < new Date() },
  { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });
  if (new Date(invoice.expires_at) < new Date()) return NextResponse.json({ error: 'This payment link has expired. Contact TUVA LABS for a new link.' }, { status: 410 });
  const payload = await request.json().catch(() => ({}));
  if (invoice.status === 'paid') return payload.method === 'card' ? NextResponse.json({ status: 'success' }) : NextResponse.json({ error: 'This invoice has already been paid.' }, { status: 409 });
  if (invoice.status === 'processing' || invoice.checkout_request_id) return NextResponse.json({ error: 'A payment request is already in progress. Check your phone or refresh this page shortly.' }, { status: 409 });
  if (payload.method === 'card') {
    if (!process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ error: 'Card checkout is not configured yet.' }, { status: 503 });
    const step = payload.card_step || 'initial';
    let reference = typeof payload.reference === 'string' ? payload.reference : '';
    let endpoint = '/charge';
    let chargeBody = {};
    if (step === 'initialize_popup') {
      if (invoice.card_reference) return NextResponse.json({ error: 'A card payment is already in progress. Check its status or start another payment.' }, { status: 409 });
      const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 254) : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
      reference = `tuva-${invoice.id.slice(0, 8)}-${randomUUID()}`;
      const { data: saved, error: saveError } = await admin().from('payment_invoices').update({ card_reference: reference, client_email: email })
        .eq('id', invoice.id).eq('status', 'pending').is('checkout_request_id', null).is('card_reference', null).select('id').maybeSingle();
      if (saveError || !saved) return NextResponse.json({ error: 'Could not prepare this card payment. Refresh and try again.' }, { status: 409 });
      try {
        const response = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' }, cache: 'no-store',
          body: JSON.stringify({ email, amount: String(invoice.amount_kes * 100), currency: 'KES', reference, channels: ['card'] }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.status || !result.data?.access_code) {
          await admin().from('payment_invoices').update({ card_reference: null }).eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
          console.error('[payments/card] checkout initialization rejected', { status: response.status, message: result.message });
          return NextResponse.json({ error: 'Paystack could not start card checkout. Please try again.' }, { status: 502 });
        }
        return NextResponse.json({ status: 'initialized', access_code: result.data.access_code, reference }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (error) {
        await admin().from('payment_invoices').update({ card_reference: null }).eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
        console.error('[payments/card] checkout initialization failed', { message: error?.message });
        return NextResponse.json({ error: 'Could not connect to Paystack. Please try again.' }, { status: 502 });
      }
    }
    if (step === 'initial') {
      if (invoice.card_reference) return NextResponse.json({ error: 'A card payment is already in progress. Continue or refresh to check its status.' }, { status: 409 });
      const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 254) : '';
      const holder = typeof payload.holder === 'string' ? payload.holder.trim().slice(0, 100) : '';
      const rawCard = payload.card && typeof payload.card === 'object' ? payload.card : {};
      const number = String(rawCard.number || '').replace(/\D/g, '');
      const cvv = String(rawCard.cvv || '').replace(/\D/g, '');
      const month = String(rawCard.expiry_month || '').padStart(2, '0');
      const year = String(rawCard.expiry_year || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
      if (!holder || number.length < 12 || number.length > 19 || !/^\d{3,4}$/.test(cvv) || !/^\d{2}$/.test(month) || Number(month) < 1 || Number(month) > 12 || !/^\d{2,4}$/.test(year)) {
        return NextResponse.json({ error: 'Check the cardholder name, card number, expiry date and security code.' }, { status: 400 });
      }
      const normalizedYear = year.length === 2 ? `20${year}` : year;
      const expiry = new Date(Number(normalizedYear), Number(month), 0, 23, 59, 59);
      if (!Number.isFinite(expiry.getTime()) || expiry < new Date()) return NextResponse.json({ error: 'This card has expired. Check the expiry date.' }, { status: 400 });
      reference = `tuva-${invoice.id.slice(0, 8)}-${randomUUID()}`;
      const { data: saved, error } = await admin().from('payment_invoices').update({ card_reference: reference, client_email: email })
        .eq('id', invoice.id).eq('status', 'pending').is('checkout_request_id', null).is('card_reference', null).select('id').maybeSingle();
      if (error || !saved) return NextResponse.json({ error: 'Could not prepare this card payment. Refresh and try again.' }, { status: 409 });
      const [firstName, ...lastNames] = holder.split(/\s+/);
      chargeBody = { email, amount: String(invoice.amount_kes * 100), currency: 'KES', reference,
        first_name: firstName, last_name: lastNames.join(' ') || undefined,
        use_hosted_url: true,
        card: { number, cvv, expiry_month: month, expiry_year: normalizedYear.slice(-2), cardholder_name: holder } };
    } else {
      if (!reference || reference !== invoice.card_reference) return NextResponse.json({ error: 'This card authorization session is no longer active. Start again.' }, { status: 409 });
      if (step === 'verify') {
        try {
          const verify = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store' });
          const result = await verify.json();
          const paid = verify.ok && result.status && result.data?.status === 'success' && result.data?.currency === 'KES' && result.data?.amount === invoice.amount_kes * 100;
          if (paid) {
            const { error: updateError } = await admin().from('payment_invoices').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
            if (updateError) throw updateError;
          }
          const failed = verify.ok && result.data?.status === 'failed';
          if (failed) await admin().from('payment_invoices').update({ card_reference: null }).eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
          return NextResponse.json({ status: paid ? 'success' : failed ? 'failed' : 'pending', message: failed ? 'Your bank did not approve the card payment. You can try again.' : undefined });
        } catch { return NextResponse.json({ error: 'Could not check the card payment yet. Try again shortly.' }, { status: 502 }); }
      }
      const field = typeof payload.value === 'string' ? payload.value.trim() : '';
      const challenge = { pin: ['send_pin', 'submit_pin'], otp: ['send_otp', 'submit_otp'], phone: ['send_phone', 'submit_phone'], birthday: ['send_birthday', 'submit_birthday'], cvc: ['send_cvc', 'submit_cvc'] };
      const mapping = Object.entries(challenge).find(([, values]) => values[0] === step);
      if (mapping) {
        if (!field) return NextResponse.json({ error: 'Enter the requested verification value.' }, { status: 400 });
        endpoint += `/${mapping[1][1]}`; chargeBody = { [mapping[0]]: field, reference };
      } else if (step === 'send_address') {
        const address = payload.address || {};
        if (!address.street || !address.city || !address.state || !address.zip_code) return NextResponse.json({ error: 'Complete all billing address fields.' }, { status: 400 });
        endpoint += '/submit_address'; chargeBody = { reference, address: address.street, city: address.city, state: address.state, zip_code: address.zip_code };
      } else return NextResponse.json({ error: 'Unsupported card verification step.' }, { status: 400 });
    }
    try {
      const response = await fetch(`https://api.paystack.co${endpoint}`, {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify(chargeBody),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.status || !result.data) {
        if (step === 'initial') await admin().from('payment_invoices').update({ card_reference: null }).eq('id', invoice.id).eq('card_reference', reference);
        console.error('[payments/card] Paystack charge rejected', { status: response.status, message: result.message });
        return NextResponse.json({ error: 'Paystack could not authorize this card. Check the details or try another card.' }, { status: 502 });
      }
      const data = result.data;
      reference = data.reference || reference;
      if (data.reference && data.reference !== invoice.card_reference) await admin().from('payment_invoices').update({ card_reference: data.reference }).eq('id', invoice.id).eq('status', 'pending');
      if (data.status === 'success') {
        const verify = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store' });
        const verified = await verify.json();
        const paid = verify.ok && verified.status && verified.data?.status === 'success' && verified.data?.currency === 'KES' && verified.data?.amount === invoice.amount_kes * 100;
        if (paid) {
          const { error: updateError } = await admin().from('payment_invoices').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
          if (updateError) throw updateError;
        }
        return NextResponse.json({ status: paid ? 'success' : 'pending', reference });
      }
      if (['failed', 'timeout'].includes(data.status)) {
        await admin().from('payment_invoices').update({ card_reference: null }).eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
        return NextResponse.json({ status: 'failed', message: data.message || result.message || 'Card payment was not approved.' });
      }
      return NextResponse.json({ status: data.status || 'pending', reference, display_text: data.display_text || null, url: data.url || null });
    } catch (error) {
      console.error('[payments/card] initialization failed', { message: error?.message });
      return NextResponse.json({ status: 'pending', reference, display_text: 'We are waiting for the card provider. Check the payment status in a few seconds.' });
    }
  }
  if (!darajaConfigured()) return NextResponse.json({ error: 'M-Pesa checkout is not configured yet.' }, { status: 503 });
  const phone = normalizePhone(payload.phone);
  if (!phone) return NextResponse.json({ error: 'Enter a valid Kenyan Safaricom number, for example 0712345678.' }, { status: 400 });

  const { data: claimed, error: claimError } = await admin().from('payment_invoices').update({ status: 'processing', phone })
    .eq('id', invoice.id).eq('status', 'pending').is('checkout_request_id', null).select('id').maybeSingle();
  if (claimError || !claimed) return NextResponse.json({ error: 'A payment request is already in progress. Refresh and try again shortly.' }, { status: 409 });
  try {
    const accessToken = await getDarajaAccessToken();
    const timestamp = darajaTimestamp();
    const shortcode = process.env.MPESA_SHORTCODE;
    const partyB = process.env.MPESA_TRANSACTION_TYPE === 'CustomerBuyGoodsOnline'
      ? process.env.MPESA_PARTY_B
      : (process.env.MPESA_PARTY_B || shortcode);
    const password = Buffer.from(`${shortcode}${process.env.MPESA_PASSKEY}${timestamp}`).toString('base64');
    const callbackUrl = `${new URL(request.url).origin}/api/mpesa/callback/${encodeURIComponent(process.env.MPESA_CALLBACK_TOKEN)}`;
    const response = await fetch(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ BusinessShortCode: shortcode, Password: password, Timestamp: timestamp,
        TransactionType: process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline', Amount: invoice.amount_kes, PartyA: phone, PartyB: partyB,
        PhoneNumber: phone, CallBackURL: callbackUrl, AccountReference: `TUVA${invoice.id.slice(0, 8)}`,
        TransactionDesc: invoice.description.slice(0, 13) }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ResponseCode !== '0' || !result.CheckoutRequestID) {
      console.error('[payments/stk] Daraja rejected request', { status: response.status, responseCode: result.ResponseCode, message: result.errorMessage || result.ResponseDescription });
      await admin().from('payment_invoices').update({ status: 'pending', phone, result_description: String(result.errorMessage || result.ResponseDescription || 'Daraja request failed').slice(0, 500) }).eq('id', invoice.id).eq('status', 'processing');
      return NextResponse.json({ error: 'M-Pesa could not start the payment. Check the number and try again.' }, { status: 502 });
    }
    const { error } = await admin().from('payment_invoices').update({ status: 'pending', merchant_request_id: result.MerchantRequestID || null, checkout_request_id: result.CheckoutRequestID })
      .eq('id', invoice.id).eq('status', 'processing');
    if (error) throw new Error('Could not store the Daraja checkout request.');
    return NextResponse.json({ message: 'STK prompt sent. Enter your M-Pesa PIN on your phone, then wait for confirmation.' });
  } catch (error) {
    console.error('[payments/stk] request failed', { message: error?.message });
    await admin().from('payment_invoices').update({ status: 'pending', result_description: 'Could not reach M-Pesa. Please retry.' }).eq('id', invoice.id).eq('status', 'processing');
    return NextResponse.json({ error: 'Could not connect to M-Pesa. Please try again.' }, { status: 502 });
  }
}
