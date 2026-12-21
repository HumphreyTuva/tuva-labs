import { createHash } from 'node:crypto';
import { admin } from './supabase';

// Allow normal customer retries and shared office/mobile networks while still
// limiting automated invoice creation from a single IP.
const LIMIT = 20;
const WINDOW_SECONDS = 15 * 60;

export async function checkPaymentRateLimit(request) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceKey || !supabaseUrl) return { allowed: false, unavailable: true };
  const forwarded = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  const key = createHash('sha256').update(`${serviceKey}:${ip}`).digest('hex');
  const { data, error } = await admin().rpc('consume_payment_rate_limit', {
    p_key: key, p_limit: LIMIT, p_window_seconds: WINDOW_SECONDS,
  });
  if (error) {
    console.error('[payments/quick] rate-limit check failed', { message: error.message });
    return { allowed: false, unavailable: true };
  }
  return { allowed: data === true, unavailable: false };
}
