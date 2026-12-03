import crypto from 'crypto';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { syncAll } from '@/lib/sync';
export const maxDuration = 60;
export async function POST(req) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  const body = await req.text();
  const sig = Buffer.from(req.headers.get('x-hub-signature-256') || '');
  const mac = Buffer.from('sha256=' + crypto.createHmac('sha256', secret || '').update(body).digest('hex'));
  if (!secret || sig.length !== mac.length || !crypto.timingSafeEqual(sig, mac)) return new Response('Bad signature', { status: 401 });
  if (req.headers.get('x-github-event') === 'ping') return Response.json({ pong: true });
  after(async () => { await syncAll(); revalidatePath('/', 'layout'); });
  return Response.json({ queued: true });
}
