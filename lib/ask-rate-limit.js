import { createHash } from 'node:crypto';
import { admin } from './supabase';

const WINDOW_SECONDS = 10 * 60;
const REQUEST_LIMIT = 12;
const localBuckets = new Map();

function localRateLimit(ip) {
  const now = Date.now();
  if (localBuckets.size > 5000) {
    for (const [key, bucket] of localBuckets) if (bucket.resetAt <= now) localBuckets.delete(key);
  }
  const key = createHash('sha256').update(ip || 'unknown').digest('hex');
  let bucket = localBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_SECONDS * 1000 };
    localBuckets.set(key, bucket);
  }
  if (bucket.count >= REQUEST_LIMIT) return { allowed: false, unavailable: false, degraded: true };
  bucket.count += 1;
  return { allowed: true, unavailable: false, degraded: true };
}

export async function checkAskRateLimit(req) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const forwarded = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  if (!serviceKey) return localRateLimit(ip);

  try {
    const key = createHash('sha256').update(`${serviceKey}:${ip}`).digest('hex');
    const { data, error } = await admin().rpc('consume_ai_rate_limit', {
      p_key: key,
      p_limit: REQUEST_LIMIT,
      p_window_seconds: WINDOW_SECONDS,
    });
    if (error) {
      console.error('[api/ask] Rate limit check failed', { message: error.message });
      return localRateLimit(ip);
    }
    return { allowed: data === true, unavailable: false };
  } catch (error) {
    console.error('[api/ask] Rate limit check failed', { name: error?.name, message: error?.message });
    return localRateLimit(ip);
  }
}
