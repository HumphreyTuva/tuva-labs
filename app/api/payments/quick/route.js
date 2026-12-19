import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase';
import { hashCheckoutToken, normalizePhone, darajaConfigured } from '@/lib/mpesa';
import { checkPaymentRateLimit } from '@/lib/payment-rate-limit';

export const runtime = 'nodejs';

export async function POST(request) {
  const rate = await checkPaymentRateLimit(request);
  if (rate.unavailable) return NextResponse.json({ error: 'Checkout is temporarily unavailable. Please try again later.' }, { status: 503 });
  if (!rate.allowed) return NextResponse.json({ error: 'Too many payment attempts. Please wait a few minutes and try again.' }, { status: 429 });
  const body = await request.json().catch(() => ({}));
  const method = body.method === 'card' ? 'card' : 'mpesa';
  if (method === 'card' && !process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ error: 'Card checkout is not configured yet.' }, { status: 503 });
  if (method === 'mpesa' && !darajaConfigured()) return NextResponse.json({ error: 'M-Pesa checkout is not configured yet.' }, { status: 503 });
  const amount = Number(body.amount_kes);
  const phone = normalizePhone(body.phone);
  const email = typeof body.email === 'string' ? body.email.trim().slice(0, 254) : '';
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000) {
    return NextResponse.json({ error: 'Enter a whole-number amount between KES 1 and KES 1,000,000.' }, { status: 400 });
  }
  if (method === 'mpesa' && !phone) return NextResponse.json({ error: 'Enter a valid Kenyan Safaricom number, for example 0712345678.' }, { status: 400 });
  if (method === 'card' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address for the card receipt.' }, { status: 400 });
  const token = randomBytes(32).toString('base64url');
  const { error } = await admin().from('payment_invoices').insert({
    token_hash: hashCheckoutToken(token), amount_kes: amount, description: 'TUVA LABS payment', phone: method === 'mpesa' ? phone : null,
    client_email: method === 'card' ? email : null,
  });
  if (error) {
    console.error('[payments/quick] invoice insert failed', { message: error.message });
    return NextResponse.json({ error: 'Could not prepare the payment. Please try again.' }, { status: 503 });
  }
  return NextResponse.json({ token }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
}
