import { createHash } from 'node:crypto';
import { admin } from './supabase';

// Allow normal customer retries and shared office/mobile networks while still
// limiting automated invoice creation from a single IP.
const LIMIT = 20;
const WINDOW_SECONDS = 15 * 60;
const ATTEMPT_LIMIT = 5;

async function consume(key, limit) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || !process.env.NEXT_PUBLIC_SUPABASE_URL) return { allowed: false, unavailable: true };
  const hashedKey = createHash('sha256').update(`${serviceKey}:${key}`).digest('hex');
  try {
    const { data, error } = await admin().rpc('consume_payment_rate_limit', {
      p_key: hashedKey, p_limit: limit, p_window_seconds: WINDOW_SECONDS,
    });
    if (error) {
      console.error('[payments] rate-limit check failed', { message: error.message });
      return { allowed: false, unavailable: true };
    }
    return { allowed: data === true, unavailable: false };
  } catch (error) {
    console.error('[payments] rate-limit check failed', { name: error?.name, message: error?.message });
    return { allowed: false, unavailable: true };
  }
}

export async function checkPaymentRateLimit(request) {
  const forwarded = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  return consume(`ip:${ip}`, LIMIT);
}

export async function checkPaymentAttemptRateLimit({ invoiceId, phone }) {
  const invoiceResult = await consume(`invoice:${invoiceId}`, ATTEMPT_LIMIT);
  if (invoiceResult.unavailable || !invoiceResult.allowed) return invoiceResult;
  if (!phone) return invoiceResult;
  return consume(`phone:${phone}`, ATTEMPT_LIMIT);
}
