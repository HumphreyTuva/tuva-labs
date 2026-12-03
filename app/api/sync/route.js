import { revalidatePath } from 'next/cache';
import { syncAll } from '@/lib/sync';
export const maxDuration = 60;
// Daily Vercel cron (and manual runs): Authorization: Bearer <CRON_SECRET>
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 });
  const out = await syncAll();
  revalidatePath('/', 'layout');
  return Response.json(out);
}
