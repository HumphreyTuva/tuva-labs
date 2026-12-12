import { getProjects } from '@/lib/projects';
import { SITE } from '@/lib/config';
import { assistantSystem } from '@/lib/assistant';

function localAnswer(q, projects) {
  const question = q.toLowerCase();
  const matches = projects.filter((p) => question.includes(p.title.toLowerCase()));

  if (/^(okay|ok|thanks|thank you|got it)[.! ]*$/.test(question.trim())) {
    return `You're welcome. You can ask me about Humphrey's projects, technologies, availability, or how to start a project.`;
  }
  if (matches.length) {
    return matches.map((p) => `${p.title}: ${p.description} Built with ${(p.languages || []).join(', ')}${p.live_url ? `. See it at ${p.live_url}` : ''}.`).join(' ');
  }
  if (/next\.?\s?js|nextjs/.test(question)) {
    return 'Yes. This TUVA LABS portfolio is built with Next.js. The listed portfolio projects also use technologies including Django, React, PostgreSQL, Kotlin and REST APIs.';
  }
  if (/start|contact|quote/.test(question)) {
    return `Share a short description of what you need at ${SITE.email}, and Humphrey can discuss the next steps.`;
  }
  if (/built|project|portfolio|work|experience/.test(question)) {
    return `Recent work includes Mindfulness Supplies, a live inventory and point-of-sale system; SmartSeason, an agricultural operations platform; and PesaIQ, an Android budgeting app that reads M-Pesa messages. The projects use Django, React, PostgreSQL, Kotlin and Android.`;
  }
  if (/mobile|android|app/.test(question)) {
    return 'Yes. PesaIQ is an Android app built with Kotlin and Room that reads M-Pesa SMS messages to track transactions and manage budgets.';
  }
  if (/m.?pesa|payment|pay/.test(question)) {
    return 'Yes. PesaIQ works with M-Pesa transaction messages, and M-Pesa integrations are among the services available for new projects.';
  }
  if (/hire|available|availability|job|contract|freelance|full.?time/.test(question)) {
    return 'Humphrey is open to contract and full-time opportunities. You can get in touch at ' + SITE.email + '.';
  }
  if (/skill|technology|tech stack|language/.test(question)) {
    return 'The portfolio projects use Django, React, PostgreSQL, Python, Kotlin, Android, Room and REST APIs. Humphrey also builds web and mobile apps, APIs, AI solutions and business automation.';
  }
  return `I can help with questions about Humphrey's projects, skills and availability. For anything else, contact him at ${SITE.email}.`;
}

export async function POST(req) {
  const { q, history: rawHistory } = await req.json().catch(() => ({}));
  if (!q || typeof q !== 'string' || q.length > 500) return Response.json({ a: 'Please ask a shorter question.' });
  const history = Array.isArray(rawHistory) ? rawHistory.filter((m) => ['user', 'model'].includes(m?.role) && typeof m?.text === 'string').slice(-12).map((m) => ({ role: m.role, parts: [{ text: m.text.slice(0, 1500) }] })) : [];
  const projects = await getProjects();
  const system = assistantSystem(projects);
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return Response.json({ a: localAnswer(q, projects) });
    let model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const requestBody = JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [...history, { role: 'user', parts: [{ text: q }] }] });
    const requestModel = (name) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: requestBody,
    });
    let r = await requestModel(model);
    if (r.status === 404 && model !== 'gemini-3.5-flash-lite') {
      model = 'gemini-3.5-flash-lite';
      r = await requestModel(model);
    }
    const a = (await r.json())?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (a) return Response.json({ a });
  } catch {}
  return Response.json({ a: localAnswer(q, projects) });
}
