import crypto from 'crypto';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { syncAll } from '@/lib/sync';
export const maxDuration = 60;
const SYNC_EVENTS = new Set(['push', 'repository', 'release']);

export async function POST(req) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[github-webhook] GITHUB_WEBHOOK_SECRET is not set');
    return new Response('Unauthorized', { status: 401 });
  }
  const body = await req.text();
  const sig = Buffer.from(req.headers.get('x-hub-signature-256') || '');
  const mac = Buffer.from('sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex'));
  if (sig.length !== mac.length || !crypto.timingSafeEqual(sig, mac)) return new Response('Bad signature', { status: 401 });
  const event = req.headers.get('x-github-event') || '';
  if (event === 'ping') return Response.json({ pong: true });
  if (!SYNC_EVENTS.has(event)) return Response.json({ ignored: true, event });
  after(async () => {
    try {
      await syncAll();
      revalidatePath('/', 'layout');
    } catch (err) {
      console.error('[github-webhook] sync failed:', err);
    }
  });
  return Response.json({ queued: true });
}
