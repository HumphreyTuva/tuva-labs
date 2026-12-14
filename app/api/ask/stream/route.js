import { getProjects } from '@/lib/projects';
import { assistantSystem } from '@/lib/assistant';
import { checkAskRateLimit } from '@/lib/ask-rate-limit';

export const runtime = 'nodejs';

export async function POST(req) {
  const { q, history: rawHistory } = await req.json().catch(() => ({}));
  if (!q || typeof q !== 'string' || q.length > 500) {
    return Response.json({ error: 'Please ask a question of 500 characters or fewer.' }, { status: 400 });
  }
  const rate = await checkAskRateLimit(req);
  if (rate.unavailable) return Response.json({ error: 'The AI assistant is temporarily unavailable.' }, { status: 503 });
  if (!rate.allowed) return Response.json({ error: 'You have reached the chat limit. Please try again in a few minutes.' }, { status: 429 });
  if (rate.degraded) return Response.json({ error: 'The assistant is using its local answer mode.' }, { status: 503 });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: 'AI assistant is not configured.' }, { status: 503 });
  const history = Array.isArray(rawHistory) ? rawHistory.filter((m) => ['user', 'model'].includes(m?.role) && typeof m?.text === 'string').slice(-12).map((m) => ({ role: m.role, parts: [{ text: m.text.slice(0, 1500) }] })) : [];

  try {
    const configuredModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const projects = await getProjects();
    const requestBody = JSON.stringify({ systemInstruction: { parts: [{ text: assistantSystem(projects) }] }, contents: [...history, { role: 'user', parts: [{ text: q }] }] });
    const requestModel = (model) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: requestBody,
      signal: AbortSignal.timeout(20000),
    });
    let model = configuredModel;
    let upstream = await requestModel(model);
    // Recover deployments still configured with a model that has lost project access.
    if (upstream.status === 404 && model !== 'gemini-3.5-flash-lite') {
      model = 'gemini-3.5-flash-lite';
      upstream = await requestModel(model);
    }
    if (!upstream.ok || !upstream.body) {
      let providerMessage = '';
      try { providerMessage = (await upstream.json())?.error?.message || ''; } catch {}
      console.error('[api/ask/stream] Gemini request failed', { model, status: upstream.status, message: providerMessage.slice(0, 500) });
      return Response.json({ error: 'The AI service is temporarily unavailable.' }, { status: 502 });
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = '';
    const body = new ReadableStream({
      async pull(controller) {
        const { value, done } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          if (buffer.startsWith('data:')) sendLine(buffer, controller, encoder);
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        let newline;
        while ((newline = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (line.startsWith('data:')) sendLine(line, controller, encoder);
        }
      },
      cancel() { reader.cancel(); },
    });
    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' } });
  } catch (error) {
    console.error('[api/ask/stream] Request failed', { name: error?.name, message: error?.message });
    return Response.json({ error: 'The AI service is temporarily unavailable.' }, { status: 502 });
  }
}

function sendLine(line, controller, encoder) {
  try {
    const data = JSON.parse(line.slice(5).trim());
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
    if (text) controller.enqueue(encoder.encode(text));
  } catch {}
}
