import { createHash } from 'node:crypto';
import { admin } from './supabase';

const WINDOW_SECONDS = 10 * 60;
const REQUEST_LIMIT = 12;

export async function checkAskRateLimit(req) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return { allowed: false, unavailable: true };

  const forwarded = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim();
  if (!ip) return { allowed: false, unavailable: true };

  try {
    const key = createHash('sha256').update(`${serviceKey}:${ip}`).digest('hex');
    const { data, error } = await admin().rpc('consume_ai_rate_limit', {
      p_key: key,
      p_limit: REQUEST_LIMIT,
      p_window_seconds: WINDOW_SECONDS,
    });
    if (error) {
      console.error('[api/ask] Rate limit check failed', { message: error.message });
      return { allowed: false, unavailable: true };
    }
    return { allowed: data === true, unavailable: false };
  } catch (error) {
    console.error('[api/ask] Rate limit check failed', { name: error?.name, message: error?.message });
    return { allowed: false, unavailable: true };
  }
}
