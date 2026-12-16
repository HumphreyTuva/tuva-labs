import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase';
import { hashCheckoutToken, normalizePhone, darajaConfigured, getDarajaAccessToken, darajaTimestamp, darajaBaseUrl } from '@/lib/mpesa';

export const runtime = 'nodejs';

async function findInvoice(token) {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token || '') || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { data } = await admin().from('payment_invoices').select('id,amount_kes,description,status,checkout_request_id,expires_at,mpesa_receipt,result_description')
    .eq('token_hash', hashCheckoutToken(token)).maybeSingle();
  return data;
}

export async function GET(_request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });
  return NextResponse.json({ amount_kes: invoice.amount_kes, description: invoice.description, status: invoice.status,
    in_progress: Boolean(invoice.checkout_request_id),
    failure_reason: invoice.status === 'failed' ? invoice.result_description : null,
    receipt: invoice.status === 'paid' ? invoice.mpesa_receipt : null, expired: new Date(invoice.expires_at) < new Date() },
  { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });
  if (!darajaConfigured()) return NextResponse.json({ error: 'M-Pesa checkout is not configured yet.' }, { status: 503 });
  if (new Date(invoice.expires_at) < new Date()) return NextResponse.json({ error: 'This payment link has expired. Contact TUVA LABS for a new link.' }, { status: 410 });
  if (invoice.status === 'paid') return NextResponse.json({ error: 'This invoice has already been paid.' }, { status: 409 });
  if (invoice.status === 'processing' || invoice.checkout_request_id) return NextResponse.json({ error: 'A payment request is already in progress. Check your phone or refresh this page shortly.' }, { status: 409 });
  const payload = await request.json().catch(() => ({}));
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
