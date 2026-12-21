import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase';
import { safeSecretMatch } from '@/lib/mpesa';

export const runtime = 'nodejs';

export async function POST(request, { params }) {
  const { secret } = await params;
  let decodedSecret = '';
  try {
    decodedSecret = decodeURIComponent(secret || '');
  } catch {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Not found' }, { status: 404 });
  }

  if (!process.env.MPESA_CALLBACK_TOKEN || !safeSecretMatch(decodedSecret, process.env.MPESA_CALLBACK_TOKEN)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Not found' }, { status: 404 });
  }

  const payload = await request.json().catch(() => null);
  const callback = payload?.Body?.stkCallback;
  if (!callback?.CheckoutRequestID || !Number.isInteger(callback.ResultCode)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid callback' }, { status: 400 });
  }

  const checkoutRequestId = String(callback.CheckoutRequestID);
  const supabase = admin();
  const { data: invoice, error: selectError } = await supabase
    .from('payment_invoices')
    .select('id,amount_kes,status')
    .eq('checkout_request_id', checkoutRequestId)
    .maybeSingle();

  if (selectError) {
    console.error('[mpesa/callback] invoice lookup failed', { checkoutRequestId, message: selectError.message });
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Temporary error' }, { status: 500 });
  }

  if (!invoice) {
    if (callback.ResultCode === 0) {
      const items = callback.CallbackMetadata?.Item || [];
      const receipt = items.find((entry) => entry.Name === 'MpesaReceiptNumber')?.Value;
      const amount = items.find((entry) => entry.Name === 'Amount')?.Value;
      console.error('[mpesa/callback] unmatched success callback', { checkoutRequestId, receipt, amount });
    }
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback received' });
  }

  if (invoice.status === 'paid') {
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback received' });
  }

  if (callback.ResultCode === 0) {
    const items = callback.CallbackMetadata?.Item || [];
    const value = (name) => items.find((entry) => entry.Name === name)?.Value;
    const paidAmount = Number(value('Amount'));
    const expectedAmount = Number(invoice.amount_kes);
    const rawReceipt = value('MpesaReceiptNumber');
    const receipt = rawReceipt != null ? String(rawReceipt).trim().slice(0, 32) : '';

    if (!Number.isFinite(paidAmount) || !Number.isFinite(expectedAmount) || paidAmount !== expectedAmount || !receipt) {
      console.error('[mpesa/callback] success callback amount or receipt did not match invoice', {
        invoiceId: invoice.id,
        checkoutRequestId,
        paidAmount,
        expectedAmount,
        hasReceipt: Boolean(receipt),
      });
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Payment details could not be verified' }, { status: 400 });
    }

    const rawPhone = value('PhoneNumber');
    const updatePayload = {
      status: 'paid',
      mpesa_receipt: receipt,
      result_code: 0,
      result_description: 'Payment confirmed',
      paid_at: new Date().toISOString(),
    };
    if (rawPhone != null && String(rawPhone).trim()) {
      updatePayload.phone = String(rawPhone).trim().slice(0, 20);
    }

    const { data: updated, error: updateError } = await supabase
      .from('payment_invoices')
      .update(updatePayload)
      .eq('id', invoice.id)
      .eq('checkout_request_id', checkoutRequestId)
      .neq('status', 'paid')
      .select('id')
      .maybeSingle();

    if (updateError) {
      console.error('[mpesa/callback] failed to mark invoice paid', {
        invoiceId: invoice.id,
        checkoutRequestId,
        receipt,
        paidAmount,
        message: updateError.message,
      });
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Temporary error' }, { status: 500 });
    }

    if (!updated) {
      console.warn('[mpesa/callback] success callback did not update invoice (possible concurrent payment or retry)', {
        invoiceId: invoice.id,
        checkoutRequestId,
        receipt,
        paidAmount,
      });
    }
  } else {
    if (invoice.status === 'failed') {
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback received' });
    }

    const { error: updateError } = await supabase
      .from('payment_invoices')
      .update({
        status: 'failed',
        result_code: callback.ResultCode,
        result_description: String(callback.ResultDesc || 'Payment was not completed').slice(0, 500),
      })
      .eq('id', invoice.id)
      .eq('checkout_request_id', checkoutRequestId)
      .in('status', ['pending', 'processing']);

    if (updateError) {
      console.error('[mpesa/callback] failed to mark invoice failed', {
        invoiceId: invoice.id,
        checkoutRequestId,
        resultCode: callback.ResultCode,
        message: updateError.message,
      });
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Temporary error' }, { status: 500 });
    }
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback processed' });
}
