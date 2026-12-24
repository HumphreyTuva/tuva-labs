import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { admin } from '@/lib/supabase';
import { SITE } from '@/lib/config';
import { checkPaymentAttemptRateLimit } from '@/lib/payment-rate-limit';
import { hashCheckoutToken, normalizePhone, darajaConfigured, getDarajaAccessToken, darajaTimestamp, darajaBaseUrl } from '@/lib/mpesa';

export const runtime = 'nodejs';

async function findInvoice(token) {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token || '') || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { data } = await admin().from('payment_invoices')
    .select('id,amount_kes,description,status,phone,checkout_request_id,card_reference,expires_at,mpesa_receipt,result_description,paid_at')
    .eq('token_hash', hashCheckoutToken(token))
    .maybeSingle();
  return data;
}

export async function GET(_request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });

  let cardStatus = null;
  let cardFailure = null;
  let cardMessage = null;
  let didUpdate = false;
  const expectedAmount = Math.round(Number(invoice.amount_kes) * 100);
  const activeCardReference = invoice.card_reference;

  const shouldVerifyCard = activeCardReference && invoice.status !== 'paid' && process.env.PAYSTACK_SECRET_KEY;
  let verificationClaimed = false;
  if (shouldVerifyCard) {
    const staleBefore = new Date(Date.now() - 15_000).toISOString();
    const { data: claim } = await admin().from('payment_invoices')
      .update({ card_checked_at: new Date().toISOString() })
      .eq('id', invoice.id).eq('status', 'pending').eq('card_reference', activeCardReference)
      .or(`card_checked_at.is.null,card_checked_at.lt.${staleBefore}`)
      .select('id').maybeSingle();
    verificationClaimed = Boolean(claim);
  }

  if (verificationClaimed) {
    try {
      const verified = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(activeCardReference)}`, {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        cache: 'no-store',
      });
      const result = await verified.json();
      if (verified.ok && result.status && result.data?.status === 'success' && result.data?.currency === 'KES' && result.data?.amount === expectedAmount) {
        const { data: markedPaid } = await admin().from('payment_invoices')
          .update({ status: 'paid', paid_at: new Date().toISOString(), result_description: null })
          .eq('id', invoice.id).eq('status', 'pending').eq('card_reference', activeCardReference)
          .select('id').maybeSingle();
        if (markedPaid) cardStatus = 'success';
        didUpdate = true;
      } else if (verified.ok && ['failed', 'reversed'].includes(result.data?.status)) {
        cardStatus = 'failed';
        cardFailure = result.data?.gateway_response || result.data?.message || 'Your bank did not approve the card payment.';
        if (result.data?.status === 'reversed') {
          console.warn('[payments/card] transaction reversed', { invoiceId: invoice.id, reference: activeCardReference });
        }
        await admin().from('payment_invoices')
          .update({ card_reference: null, result_description: String(cardFailure).slice(0, 500) })
          .eq('id', invoice.id).eq('status', 'pending').eq('card_reference', activeCardReference);
        didUpdate = true;
      } else if (verified.ok && result.status) {
        const providerStatus = result.data?.status;
        if (providerStatus === 'abandoned') {
          // Paystack can report an initialized popup transaction as abandoned
          // before the customer has entered card details. Keep polling it.
          cardStatus = 'pending';
          cardMessage = 'Complete the payment in the Paystack popup.';
        } else {
          cardStatus = providerStatus || 'pending';
          cardMessage = result.data?.gateway_response || 'Paystack has not confirmed the transaction yet.';
        }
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

  let current = invoice;
  if (didUpdate) {
    const { data: refreshed } = await admin().from('payment_invoices')
      .select('status,phone,mpesa_receipt,checkout_request_id,card_reference,expires_at,result_description,paid_at')
      .eq('id', invoice.id).maybeSingle();
    if (refreshed) current = refreshed;
  }

  const currentStatus = current.status;
  const isOpen = currentStatus === 'pending' || currentStatus === 'processing';
  const mpesaInProgress = isOpen && Boolean(current.checkout_request_id);
  const cardInProgress = isOpen && Boolean(current.card_reference);
  const activeMethod = cardInProgress ? 'card' : mpesaInProgress ? 'mpesa' : null;

  return NextResponse.json({
    amount_kes: invoice.amount_kes,
    description: invoice.description,
    status: currentStatus,
    phone: current.phone || invoice.phone || null,
    in_progress: mpesaInProgress || cardInProgress,
    mpesa_in_progress: mpesaInProgress,
    card_in_progress: cardInProgress,
    active_method: activeMethod,
    card_status: cardStatus || (currentStatus === 'paid' && current.card_reference ? 'success' : null),
    card_message: cardMessage,
    failure_reason: cardFailure || (currentStatus === 'failed' ? current.result_description : null),
    receipt: currentStatus === 'paid' ? current.mpesa_receipt || current.card_reference || null : null,
    paid_at: currentStatus === 'paid' ? current.paid_at || null : null,
    expired: new Date(current.expires_at || invoice.expires_at) < new Date(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request, { params }) {
  const { token } = await params;
  const invoice = await findInvoice(token);
  if (!invoice) return NextResponse.json({ error: 'This payment link is invalid or unavailable.' }, { status: 404 });

  const payload = await request.json().catch(() => ({}));
  if (payload.amount_kes !== undefined && Number(payload.amount_kes) !== Number(invoice.amount_kes)) {
    return NextResponse.json({ error: 'The amount changed. Refresh checkout and start a new payment.' }, { status: 409 });
  }
  if (invoice.status === 'paid') {
    return payload.method === 'card'
      ? NextResponse.json({ status: 'success' })
      : NextResponse.json({ error: 'This invoice has already been paid.' }, { status: 409 });
  }
  if (new Date(invoice.expires_at) < new Date()) {
    return NextResponse.json({ error: 'This payment link has expired. Contact TUVA LABS for a new link.' }, { status: 410 });
  }
  if (invoice.status === 'processing') {
    return NextResponse.json({ error: 'A payment request is already in progress. Check your phone or refresh this page shortly.' }, { status: 409 });
  }

  const isFailedRetry = invoice.status === 'failed';
  if (!isFailedRetry && invoice.checkout_request_id) {
    return NextResponse.json({ error: 'An M-Pesa request is already in progress. Check your phone or refresh this page shortly.' }, { status: 409 });
  }
  if (!isFailedRetry && invoice.card_reference) {
    return NextResponse.json({ error: 'A card payment is already in progress. Complete it or refresh to check its status.' }, { status: 409 });
  }

  if (payload.method === 'card') {
    if (!process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ error: 'Card checkout is not configured yet.' }, { status: 503 });
    if (payload.card_step !== 'initialize_popup') {
      return NextResponse.json({ error: 'Unsupported card checkout step. Refresh the page and try again.' }, { status: 400 });
    }
    const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 254) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    const attemptRate = await checkPaymentAttemptRateLimit({ invoiceId: invoice.id, phone: null });
    if (attemptRate.unavailable) return NextResponse.json({ error: 'Checkout is temporarily unavailable. Please try again later.' }, { status: 503 });
    if (!attemptRate.allowed) return NextResponse.json({ error: 'Too many payment attempts. Wait 15 minutes or contact TUVA LABS for help.' }, { status: 429 });

    const reference = `tuva-${invoice.id.slice(0, 8)}-${randomUUID()}`;
    const claimQuery = isFailedRetry
      ? admin().from('payment_invoices')
        .update({ status: 'pending', card_reference: reference, card_checked_at: null, client_email: email, checkout_request_id: null, merchant_request_id: null, result_description: null })
        .eq('id', invoice.id).eq('status', 'failed')
      : admin().from('payment_invoices')
        .update({ card_reference: reference, card_checked_at: null, client_email: email, result_description: null })
        .eq('id', invoice.id).eq('status', 'pending').is('checkout_request_id', null).is('card_reference', null);
    const { data: saved, error: saveError } = await claimQuery.select('id').maybeSingle();
    if (saveError || !saved) return NextResponse.json({ error: 'Could not prepare this card payment. Refresh and try again.' }, { status: 409 });

    try {
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ email, amount: String(Math.round(Number(invoice.amount_kes) * 100)), currency: 'KES', reference, channels: ['card'] }),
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

  if (!darajaConfigured() || !process.env.MPESA_CALLBACK_TOKEN) {
    return NextResponse.json({ error: 'M-Pesa checkout is not configured yet.' }, { status: 503 });
  }
  const phone = normalizePhone(payload.phone);
  if (!phone) return NextResponse.json({ error: 'Enter a valid Kenyan Safaricom number, for example 0712345678.' }, { status: 400 });
  const attemptRate = await checkPaymentAttemptRateLimit({ invoiceId: invoice.id, phone });
  if (attemptRate.unavailable) return NextResponse.json({ error: 'Checkout is temporarily unavailable. Please try again later.' }, { status: 503 });
  if (!attemptRate.allowed) return NextResponse.json({ error: 'Too many payment attempts. Wait 15 minutes or contact TUVA LABS for help.' }, { status: 429 });

  const claimQuery = isFailedRetry
    ? admin().from('payment_invoices')
      .update({ status: 'processing', phone, checkout_request_id: null, merchant_request_id: null, card_reference: null, result_description: null })
      .eq('id', invoice.id).eq('status', 'failed')
    : admin().from('payment_invoices')
      .update({ status: 'processing', phone, result_description: null })
      .eq('id', invoice.id).eq('status', 'pending').is('checkout_request_id', null).is('card_reference', null);
  const { data: claimed, error: claimError } = await claimQuery.select('id').maybeSingle();
  if (claimError || !claimed) return NextResponse.json({ error: 'A payment request is already in progress. Refresh and try again shortly.' }, { status: 409 });

  let darajaSent = false;
  let sentCheckoutRequestId = null;
  try {
    const accessToken = await getDarajaAccessToken();
    const timestamp = darajaTimestamp();
    const shortcode = process.env.MPESA_SHORTCODE;
    const partyB = process.env.MPESA_TRANSACTION_TYPE === 'CustomerBuyGoodsOnline'
      ? process.env.MPESA_PARTY_B
      : (process.env.MPESA_PARTY_B || shortcode);
    const password = Buffer.from(`${shortcode}${process.env.MPESA_PASSKEY}${timestamp}`).toString('base64');
    const callbackUrl = `${SITE.url}/api/mpesa/callback/${encodeURIComponent(process.env.MPESA_CALLBACK_TOKEN)}`;
    const transactionDesc = String(invoice.description || 'TUVA LABS').replace(/[^a-zA-Z0-9 ]/g, '').trim().slice(0, 13) || 'Payment';

    const response = await fetch(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline',
        Amount: Math.round(Number(invoice.amount_kes)),
        PartyA: phone,
        PartyB: partyB,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: `TUVA${invoice.id.slice(0, 8)}`,
        TransactionDesc: transactionDesc,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ResponseCode !== '0' || !result.CheckoutRequestID) {
      console.error('[payments/stk] Daraja rejected request', { status: response.status, responseCode: result.ResponseCode, message: result.errorMessage || result.ResponseDescription });
      await admin().from('payment_invoices')
        .update({ status: 'pending', phone, result_description: String(result.errorMessage || result.ResponseDescription || 'Daraja request failed').slice(0, 500) })
        .eq('id', invoice.id).eq('status', 'processing');
      return NextResponse.json({ error: 'M-Pesa could not start the payment. Check the number and try again.' }, { status: 502 });
    }

    darajaSent = true;
    sentCheckoutRequestId = result.CheckoutRequestID;
    const { error } = await admin().from('payment_invoices')
      .update({ status: 'pending', merchant_request_id: result.MerchantRequestID || null, checkout_request_id: result.CheckoutRequestID })
      .eq('id', invoice.id).eq('status', 'processing');
    if (error) throw new Error('Could not store the Daraja checkout request.');
    return NextResponse.json({ message: 'STK prompt sent. Enter your M-Pesa PIN on your phone, then wait for confirmation.' });
  } catch (error) {
    console.error('[payments/stk] request failed', { message: error?.message, darajaSent, invoiceId: invoice.id, checkoutRequestId: sentCheckoutRequestId });
    if (darajaSent) {
      return NextResponse.json({ error: 'An M-Pesa request was sent, but we could not finish recording it. Wait a moment or contact TUVA LABS before retrying.' }, { status: 502 });
    }
    await admin().from('payment_invoices').update({ status: 'pending', result_description: 'Could not reach M-Pesa. Please retry.' }).eq('id', invoice.id).eq('status', 'processing');
    return NextResponse.json({ error: 'Could not connect to M-Pesa. Please try again.' }, { status: 502 });
  }
}
