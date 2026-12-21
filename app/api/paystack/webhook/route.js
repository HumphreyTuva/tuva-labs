import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function POST(request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    console.error('[paystack/webhook] PAYSTACK_SECRET_KEY is not set');
    return NextResponse.json({ error: 'Not configured' }, { status: 500 });
  }

  const rawBody = await request.text();
  const signatureHeader = (request.headers.get('x-paystack-signature') || '').trim().toLowerCase();
  const expected = createHmac('sha512', secret).update(rawBody).digest('hex');
  const signatureBuffer = Buffer.from(signatureHeader, 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  if (signatureBuffer.length !== expectedBuffer.length || !timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (event?.event !== 'charge.success') {
    return NextResponse.json({ received: true });
  }

  const data = event.data || {};
  const reference = typeof data.reference === 'string' ? data.reference.trim() : '';
  const paidAmount = Number(data.amount);
  const currency = data.currency;
  if (!reference) return NextResponse.json({ received: true });

  const supabase = admin();
  const { data: invoice, error: selectError } = await supabase
    .from('payment_invoices')
    .select('id,amount_kes,status')
    .eq('card_reference', reference)
    .maybeSingle();

  if (selectError) {
    console.error('[paystack/webhook] invoice lookup failed', { reference, message: selectError.message });
    return NextResponse.json({ error: 'Temporary error' }, { status: 500 });
  }
  if (!invoice) {
    console.error('[paystack/webhook] unmatched charge.success', { reference, paidAmount, currency });
    return NextResponse.json({ received: true });
  }
  if (invoice.status === 'paid') return NextResponse.json({ received: true });

  const expectedAmount = Math.round(Number(invoice.amount_kes) * 100);
  if (currency !== 'KES' || !Number.isFinite(paidAmount) || paidAmount !== expectedAmount) {
    console.error('[paystack/webhook] charge.success amount or currency mismatch', {
      invoiceId: invoice.id,
      reference,
      paidAmount,
      expectedAmount,
      currency,
    });
    return NextResponse.json({ received: true });
  }

  const { data: updated, error: updateError } = await supabase
    .from('payment_invoices')
    .update({ status: 'paid', paid_at: new Date().toISOString(), result_description: null })
    .eq('id', invoice.id)
    .eq('card_reference', reference)
    .neq('status', 'paid')
    .select('id')
    .maybeSingle();

  if (updateError) {
    console.error('[paystack/webhook] failed to mark invoice paid', {
      invoiceId: invoice.id,
      reference,
      paidAmount,
      message: updateError.message,
    });
    return NextResponse.json({ error: 'Temporary error' }, { status: 500 });
  }
  if (!updated) {
    console.warn('[paystack/webhook] charge.success did not update invoice (possible concurrent payment or retry)', {
      invoiceId: invoice.id,
      reference,
      paidAmount,
    });
  }

  return NextResponse.json({ received: true });
}
