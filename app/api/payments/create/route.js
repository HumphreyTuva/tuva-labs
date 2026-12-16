import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { admin } from '@/lib/supabase';
import { hashCheckoutToken, safeSecretMatch } from '@/lib/mpesa';
import { SITE } from '@/lib/config';

export const runtime = 'nodejs';

export async function POST(request) {
  if (!safeSecretMatch(request.headers.get('authorization')?.replace(/^Bearer\s+/i, ''), process.env.PAYMENT_LINK_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ error: 'Payment storage is not configured.' }, { status: 503 });
  }
  const body = await request.json().catch(() => ({}));
  const amount = Number(body.amount_kes);
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000) {
    return NextResponse.json({ error: 'Amount must be a whole number between KES 1 and 1,000,000.' }, { status: 400 });
  }
  if (!description || description.length > 160) {
    return NextResponse.json({ error: 'Add a description of 1 to 160 characters.' }, { status: 400 });
  }
  const token = randomBytes(32).toString('base64url');
  const { error } = await admin().from('payment_invoices').insert({
    token_hash: hashCheckoutToken(token), amount_kes: amount, description,
    client_name: typeof body.client_name === 'string' ? body.client_name.trim().slice(0, 100) || null : null,
    client_email: typeof body.client_email === 'string' ? body.client_email.trim().slice(0, 254) || null : null,
  });
  if (error) {
    console.error('[payments/create] database insert failed', error.message);
    return NextResponse.json({ error: 'Could not create the payment link. Check the payments migration.' }, { status: 503 });
  }
  return NextResponse.json({ url: `${SITE.url}/pay/${token}` }, { status: 201 });
}
