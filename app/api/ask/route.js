import { getProjects } from '@/lib/projects';
import { SITE } from '@/lib/config';
import { assistantSystem } from '@/lib/assistant';
import { SERVICES } from '@/lib/services';
import { checkAskRateLimit } from '@/lib/ask-rate-limit';

function localAnswer(q, projects) {
  const question = q.toLowerCase();
  const matches = projects.filter((p) => question.includes(p.title.toLowerCase()));

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(question.trim())) {
    return `Hi! I'm the TUVA LABS website assistant. Ask me about our services, project examples, or starting a project.`;
  }
  if (/^(okay|ok|thanks|thank you|got it)[.! ]*$/.test(question.trim())) {
    return `You're welcome. Ask me about TUVA LABS services, project examples, or how to discuss a project with us.`;
  }
  if (matches.length) {
    return matches.map((p) => `${p.title}: ${p.description} Built with ${(p.languages || []).join(', ')}${p.live_url ? `. See it at ${p.live_url}` : ''}.`).join(' ');
  }
  if (/next\.?\s?js|nextjs/.test(question)) {
    return 'Yes. The TUVA LABS website is built with Next.js. Our project examples also use technologies including Django, React, PostgreSQL, Kotlin and REST APIs.';
  }
  if (/what (do you|does tuva|services)|what services|your services|software company|who are you|about tuva/.test(question)) {
    const services = SERVICES.map((service) => service.t).join(', ');
    return `TUVA LABS is a software engineering and digital solutions company in Nairobi, Kenya. We work on ${services.toLowerCase()}. What are you looking to build?`;
  }
  if (/where are you|where.*based|location|in kenya|nairobi/.test(question)) {
    return 'TUVA LABS is based in Nairobi, Kenya and works with organisations in Kenya and beyond.';
  }
  if (/start|contact|quote/.test(question)) {
    return `Share a short description of what your organisation needs at ${SITE.email}, and the TUVA LABS team will discuss the next steps with you.`;
  }
  if (/built|project|portfolio|work|experience/.test(question)) {
    const recent = projects.slice(0, 3).map((p) => `${p.title}: ${p.description}`).join(' ');
    return recent || `You can browse project examples on the ${SITE.name} website. Contact ${SITE.email} if you would like details about specific work.`;
  }
  if (/mobile|android|app/.test(question)) {
    const mobile = projects.filter((p) => (p.languages || []).some((language) => /android|kotlin|mobile/i.test(language)));
    const details = mobile.map((p) => `${p.title}: ${p.description}`).join(' ');
    return `Yes. ${details || 'Mobile app development is one of our services.'} You can discuss your app idea at ${SITE.email}.`;
  }
  if (/m.?pesa|daraja|payment|paystack|card|pay/.test(question)) {
    return 'Yes. TUVA LABS integrates card payments through Paystack and M-Pesa payments through Daraja STK Push for websites, apps and business systems. Share your requirements at ' + SITE.email + '.';
  }
  if (/hire|available|availability|job|contract|freelance|full.?time/.test(question)) {
    return 'TUVA LABS works with organisations on software projects and delivery needs. Share your requirements at ' + SITE.email + ' to discuss a fit.';
  }
  if (/skill|technology|tech stack|language/.test(question)) {
    return 'Our project examples use Django, React, PostgreSQL, Python, Kotlin, Android, Room and REST APIs. TUVA LABS builds web and mobile apps, APIs, AI solutions and business automation.';
  }
  return `I can help with questions about TUVA LABS services and project examples. For anything else, contact us at ${SITE.email}.`;
}

export async function POST(req) {
  const { q, history: rawHistory } = await req.json().catch(() => ({}));
  if (!q || typeof q !== 'string' || q.length > 500) return Response.json({ a: 'Please ask a shorter question.' });
  const rate = await checkAskRateLimit(req);
  if (rate.unavailable) return Response.json({ a: 'The AI assistant is temporarily unavailable.' }, { status: 503 });
  if (!rate.allowed) return Response.json({ a: 'You have reached the chat limit. Please try again in a few minutes.' }, { status: 429 });
  const history = Array.isArray(rawHistory) ? rawHistory.filter((m) => ['user', 'model'].includes(m?.role) && typeof m?.text === 'string').slice(-12).map((m) => ({ role: m.role, parts: [{ text: m.text.slice(0, 1500) }] })) : [];
  const projects = await getProjects();
  const system = assistantSystem(projects);
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return Response.json({ a: localAnswer(q, projects) });
    let model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const requestBody = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [...history, { role: 'user', parts: [{ text: q }] }],
      generationConfig: { thinkingConfig: { thinkingLevel: 'MINIMAL' }, maxOutputTokens: 384 },
    });
    const requestModel = (name) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: requestBody,
    });
    let r = await requestModel(model);
    if (r.status === 404 && model !== 'gemini-3.5-flash-lite') {
      model = 'gemini-3.5-flash-lite';
      r = await requestModel(model);
    }
    if (!r.ok) {
      let providerMessage = '';
      try { providerMessage = (await r.json())?.error?.message || ''; } catch {}
      console.error('[api/ask] Gemini request failed', { model, status: r.status, message: providerMessage.slice(0, 500) });
    } else {
      const a = (await r.json())?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (a) return Response.json({ a });
    }
  } catch (error) {
    console.error('[api/ask] Gemini request failed', { name: error?.name, message: error?.message });
  }
  return Response.json({ a: localAnswer(q, projects) });
}
