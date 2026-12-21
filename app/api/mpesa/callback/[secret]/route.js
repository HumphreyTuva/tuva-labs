import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase';
import { safeSecretMatch } from '@/lib/mpesa';

export const runtime = 'nodejs';

export async function POST(request, { params }) {
  const { secret } = await params;
  if (!safeSecretMatch(decodeURIComponent(secret || ''), process.env.MPESA_CALLBACK_TOKEN)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Not found' }, { status: 404 });
  }
  const payload = await request.json().catch(() => null);
  const callback = payload?.Body?.stkCallback;
  if (!callback?.CheckoutRequestID || !Number.isInteger(callback.ResultCode)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid callback' }, { status: 400 });
  }
  const supabase = admin();
  const { data: invoice } = await supabase.from('payment_invoices').select('id,amount_kes,status')
    .eq('checkout_request_id', callback.CheckoutRequestID).maybeSingle();
  if (!invoice || invoice.status === 'paid' || invoice.status === 'failed') return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback received' });
  const items = callback.CallbackMetadata?.Item || [];
  const value = (name) => items.find((entry) => entry.Name === name)?.Value;
  if (callback.ResultCode === 0) {
    const paidAmount = Number(value('Amount'));
    if (!Number.isFinite(paidAmount) || paidAmount !== invoice.amount_kes || !value('MpesaReceiptNumber')) {
      console.error('[mpesa/callback] success callback amount or receipt did not match invoice', { checkoutRequestId: callback.CheckoutRequestID });
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Payment details could not be verified' }, { status: 400 });
    }
    await supabase.from('payment_invoices').update({ status: 'paid', mpesa_receipt: String(value('MpesaReceiptNumber')).slice(0, 32),
      phone: value('PhoneNumber') ? String(value('PhoneNumber')).slice(0, 20) : null, result_code: 0,
      result_description: 'Payment confirmed', paid_at: new Date().toISOString() })
      .eq('id', invoice.id).eq('checkout_request_id', callback.CheckoutRequestID).neq('status', 'paid');
  } else {
    await supabase.from('payment_invoices').update({ status: 'failed', result_code: callback.ResultCode,
      result_description: String(callback.ResultDesc || 'Payment was not completed').slice(0, 500) })
      .eq('id', invoice.id).eq('checkout_request_id', callback.CheckoutRequestID).neq('status', 'paid');
  }
  return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback processed' });
}
