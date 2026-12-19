import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { admin } from '@/lib/supabase';
import { hashCheckoutToken, normalizePhone, darajaConfigured, getDarajaAccessToken, darajaTimestamp, darajaBaseUrl } from '@/lib/mpesa';

export const runtime = 'nodejs';

async function findInvoice(token) {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token || '') || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { data } = await admin().from('payment_invoices').select('id,amount_kes,description,status,checkout_request_id,card_reference,expires_at,mpesa_receipt,result_description')
    .eq('token_hash', hashCheckoutToken(token)).maybeSingle();
  return data;
}

export async function GET(_request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });
  const requestUrl = new URL(_request.url);
  const reference = requestUrl.searchParams.get('reference');
  if (reference && invoice.status !== 'paid' && reference === invoice.card_reference && process.env.PAYSTACK_SECRET_KEY) {
    try {
      const verified = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store',
      });
      const result = await verified.json();
      if (verified.ok && result.status && result.data?.status === 'success' && result.data?.currency === 'KES' && result.data?.amount === invoice.amount_kes * 100) {
        await admin().from('payment_invoices').update({ status: 'paid', paid_at: new Date().toISOString() })
          .eq('id', invoice.id).eq('status', 'pending').eq('card_reference', reference);
      }
    } catch (error) { console.error('[payments/card] verification failed', { message: error?.message }); }
  }
  const { data: current } = await admin().from('payment_invoices').select('status,mpesa_receipt,checkout_request_id,expires_at,result_description').eq('id', invoice.id).maybeSingle();
  return NextResponse.json({ amount_kes: invoice.amount_kes, description: invoice.description, status: current?.status || invoice.status,
    in_progress: Boolean(current?.checkout_request_id),
    failure_reason: current?.status === 'failed' ? current.result_description : null,
    receipt: current?.status === 'paid' ? current.mpesa_receipt : null, expired: new Date(current?.expires_at || invoice.expires_at) < new Date() },
  { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });
  if (new Date(invoice.expires_at) < new Date()) return NextResponse.json({ error: 'This payment link has expired. Contact TUVA LABS for a new link.' }, { status: 410 });
  if (invoice.status === 'paid') return NextResponse.json({ error: 'This invoice has already been paid.' }, { status: 409 });
  if (invoice.status === 'processing' || invoice.checkout_request_id) return NextResponse.json({ error: 'A payment request is already in progress. Check your phone or refresh this page shortly.' }, { status: 409 });
  const payload = await request.json().catch(() => ({}));
  if (payload.method === 'card') {
    if (!process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ error: 'Card checkout is not configured yet.' }, { status: 503 });
    if (invoice.status === 'processing' || invoice.checkout_request_id) return NextResponse.json({ error: 'A payment request is already in progress.' }, { status: 409 });
    const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 254) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address for the card receipt.' }, { status: 400 });
    const reference = `tuva-${invoice.id.slice(0, 8)}-${randomUUID()}`;
    const callbackUrl = `${new URL(request.url).origin}/pay/${encodeURIComponent(token)}`;
    try {
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ email, amount: invoice.amount_kes * 100, currency: 'KES', reference, channels: ['card'], callback_url: callbackUrl, metadata: { invoice_id: invoice.id } }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.status || !result.data?.authorization_url) throw new Error(result.message || 'Card checkout could not be started.');
      const { data: saved, error } = await admin().from('payment_invoices').update({ card_reference: reference })
        .eq('id', invoice.id).eq('status', 'pending').is('checkout_request_id', null).select('id').maybeSingle();
      if (error || !saved) throw new Error('Could not save the card payment reference.');
      return NextResponse.json({ authorization_url: result.data.authorization_url });
    } catch (error) {
      console.error('[payments/card] initialization failed', { message: error?.message });
      return NextResponse.json({ error: 'Could not start card checkout. Please try again.' }, { status: 502 });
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
