// POST /api/agent — grounded agent turn: deterministic retrieval (always-inject) +
// rights flows + doc anatomy + facts→engine parse. Gemini temp-0 → offline templates.
// Rate limit 10/min/IP. Keys server-side. Citations only from provided context.
import { NextResponse } from 'next/server';
import { createRateLimit } from '@/lib/rate-limit';
import { heirGraphSchema } from '@/lib/schemas';
import { parseWithChain } from '@/lib/llm/chain';
import { agentSystemPrompt } from '@/lib/llm/agent-prompt';
import { extractFiles, MAX_FILES, MAX_B64_CHARS, type FilePart } from '@/lib/llm/vision';
import { searchStatutes, detectFlow, detectAnatomy, looksLikeFacts, type StatuteHit } from '@/lib/agent-search';
import sourcesPkg from '@k/sources.json';
import { DICT, type Lang } from '@/lib/i18n';

const rateLimit = createRateLimit(10, 60_000);

type ClientMsg = { role: 'user' | 'agent'; text: string };
type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };
const SOURCES = (sourcesPkg as { sources: Source[] }).sources;
const sourceById = (id: string) => SOURCES.find((s) => s.id === id);

const GEMINI_TIMEOUT = 14_000;

type QaResult = { reply: string; followUps: string[]; citations: { ref: string; sourceId?: string }[] };

function parseQa(raw: string): QaResult | null {
  try {
    const parsed = JSON.parse(raw) as Partial<QaResult>;
    if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) return null;
    return {
      reply: parsed.reply.trim().slice(0, 2500),
      followUps: (Array.isArray(parsed.followUps) ? parsed.followUps : []).filter((x) => typeof x === 'string').slice(0, 2),
      citations: (Array.isArray(parsed.citations) ? parsed.citations : []).filter((c) => c && typeof c.ref === 'string').slice(0, 6)
    };
  } catch {
    return null;
  }
}

/** One temp-0 grounded answer as strict JSON: Gemini first, Groq fallback (both no-cost). */
async function qaCall(contextBlock: string, userText: string, locale: Lang | 'roman'): Promise<(QaResult & { provider: 'gemini' | 'groq' }) | null> {
  const prompt = agentSystemPrompt(locale) + '\n\nCONTEXT:\n' + contextBlock + '\n\nUSER MESSAGE:\n' + userText;

  // 1) Gemini temp-0
  const gemKey = process.env.GEMINI_API_KEY;
  if (gemKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), GEMINI_TIMEOUT);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.8-flash'}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gemKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 700, responseMimeType: 'application/json' }
          }),
          signal: ctrl.signal
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const raw = data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? '').join('') ?? '';
        const out = parseQa(raw);
        if (out) return { ...out, provider: 'gemini' };
      }
    } catch { /* fall through to Groq */ }
  }

  // 2) Groq temp-0 (same JSON contract)
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), GEMINI_TIMEOUT);
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          temperature: 0,
          max_tokens: 700,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: agentSystemPrompt(locale) },
            { role: 'user', content: 'CONTEXT:\n' + contextBlock + '\n\nUSER MESSAGE:\n' + userText }
          ]
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const out = parseQa(data.choices?.[0]?.message?.content ?? '');
        if (out) return { ...out, provider: 'groq' };
      }
    } catch { /* offline templates next */ }
  }
  return null;
}

function statuteContext(hits: StatuteHit[]): string {
  return hits
    .map((h, i) => `[STATUTE ${i + 1}] ${h.act} · s.${h.section} — ${h.heading}\n${h.text.slice(0, 700)}`)
    .join('\n\n');
}

function offlineReply(locale: Lang | 'roman', flow: ReturnType<typeof detectFlow>, hits: StatuteHit[], anatomy: ReturnType<typeof detectAnatomy>): QaResult {
  const t = DICT[locale === 'roman' ? 'en' : locale];
  if (flow) {
    const lang = locale === 'ur' ? 'ur' : 'en';
    const steps = flow.steps.map((s, i) => `${i + 1}. ${s[lang]}`).join('\n');
    const fu = (flow.followups[lang] ?? []).slice(0, 2);
    return {
      reply: `${flow.title[lang]}\n\n${steps}\n\n${t.agent.disclaimer}`,
      followUps: fu,
      citations: flow.steps.map((s) => ({ ref: s.en.slice(0, 60), sourceId: s.sourceId }))
    };
  }
  if (anatomy) {
    const lang = locale === 'ur' ? 'ur' : 'en';
    const fields = anatomy.fields.map((f, i) => `${i + 1}. ${f.name} — ${f.purpose[lang]}`).join('\n');
    return {
      reply: `${anatomy.title[lang]}\n\n${fields}\n\n${anatomy.usedFor[lang]}\n\n${t.agent.disclaimer}`,
      followUps: [],
      citations: []
    };
  }
  if (hits.length > 0) {
    const h = hits[0];
    return {
      reply: `${locale === 'ur' ? 'آپ کے سوال سے ملتا جلتا ماخذ:' : 'Closest sourced statute to your question:'}\n• ${h.act} · s.${h.section} — ${h.heading}\n\n${h.text.slice(0, 400)}\n\n${locale === 'ur' ? 'مکمل فہرست / راستے کے لیے رہنمائی اور حقوق دیکھیں۔' : 'See Guides and Haqooq for full routes and rights.'}\n\n${t.agent.disclaimer}`,
      followUps: locale === 'ur' ? ['یہ کس صوبے میں ہے؟'] : ['Which province is this in?'],
      citations: [{ ref: `${h.act} s.${h.section}`, sourceId: 'src-dataset-paklaw' }]
    };
  }
  return {
    reply: `${locale === 'ur' ? 'اس بات کا میرے پاس ماخذ-والا جواب نہیں — گائیڈڈ فلو آزمائیں (2 منٹ)۔' : 'I don’t have a sourced answer for that yet — try the guided flow (2 minutes).'}\n\n${t.agent.disclaimer}`,
    followUps: locale === 'ur' ? ['خاندان میں کون کون ہے؟'] : ['Who is in the family?'],
    citations: []
  };
}

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: 'rate_limited', retryInSec: 60 }, { status: 429 });
  }

  let body: { messages?: unknown; locale?: unknown; files?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const messages: ClientMsg[] = Array.isArray(body.messages)
    ? body.messages
        .slice(-12)
        .map((m) => m as Partial<ClientMsg>)
        .filter((m): m is ClientMsg => (m.role === 'user' || m.role === 'agent') && typeof m.text === 'string')
    : [];
  const userTurns = messages.filter((m) => m.role === 'user');
  const lastUser = userTurns[userTurns.length - 1]?.text?.trim() ?? '';
  if (lastUser.length < 1 || lastUser.length > 4000) {
    return NextResponse.json({ error: 'bad_message_length' }, { status: 422 });
  }
  const locale: Lang | 'roman' =
    body.locale === 'ur' ? 'ur' : body.locale === 'roman' ? 'roman' : 'en';

  const files: FilePart[] = Array.isArray(body.files)
    ? body.files.slice(0, MAX_FILES).map((f) => f as Partial<FilePart>).filter((f): f is FilePart =>
        typeof f?.mime === 'string' && typeof f?.b64 === 'string' &&
        f.b64.length <= MAX_B64_CHARS &&
        ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(f.mime))
    : [];

  // conversation context = all user turns (context retention)
  let convo = userTurns.map((m) => m.text).join('\n').slice(0, 3500);

  let fileRead: 'none' | 'ok' | 'failed' = 'none';
  let extracted: string | undefined;
  if (files.length > 0) {
    const out = await extractFiles(files);
    if (out) {
      fileRead = 'ok';
      extracted = out;
      convo = `${convo}\n\n[Attached files — extracted facts]\n${out}`.slice(0, 5500);
    } else {
      fileRead = 'failed';
    }
  }

  const flow = detectFlow(convo);
  const anatomy = !flow ? detectAnatomy(convo) : null;
  const hits = searchStatutes(convo, 3);

  // ── priority: rights flow / anatomy answers beat fact-parsing
  // (a rights question like "beti ko hissa nahi mila" must not become a graph) ──
  const factsLikely = looksLikeFacts(convo) && !anatomy && !flow;
  if (factsLikely) {
    const parsed = await parseWithChain({ rawTranscript: convo, locale: locale === 'roman' ? 'roman' : locale });
    if (parsed.graph) {
      const safe = heirGraphSchema.safeParse(parsed.graph);
      if (safe.success) {
        const alive = safe.data.heirs.filter((h) => h.alive);
        if (alive.length > 0) {
          return NextResponse.json({
            kind: 'graph',
            graph: safe.data,
            provider: parsed.provider,
            fileRead,
            extracted
          });
        }
      }
    }
  }

  // ── path B: grounded QA (retrieval always injected) ──
  const contextParts: string[] = [];
  if (flow) {
    const lang = locale === 'ur' ? 'ur' : 'en';
    contextParts.push(
      `[RIGHTS FLOW — ${flow.id}]\n${flow.title[lang]}\n` +
      flow.steps.map((s, i) => `${i + 1}. ${s[lang]}  [sourceId: ${s.sourceId}]`).join('\n') +
      `\nFollow-up questions you may ask:\n${(flow.followups[lang] ?? []).map((q) => `- ${q}`).join('\n')}`
    );
  }
  if (anatomy) {
    const lang = locale === 'ur' ? 'ur' : 'en';
    contextParts.push(
      `[DOCUMENT ANATOMY — ${anatomy.id}]\n${anatomy.title[lang]}\n` +
      anatomy.fields.map((f, i) => `${i + 1}. ${f.name}: ${f.purpose[lang]}`).join('\n') +
      `\nUsed for: ${anatomy.usedFor[lang]}\n${DICT[locale === 'roman' ? 'en' : locale].agent.disclaimer}`
    );
  }
  if (hits.length > 0) contextParts.push(statuteContext(hits));
  contextParts.push(
    `[ALLOWED SOURCE IDS] ${[
      ...(flow ? flow.steps.map((s) => s.sourceId) : []),
      ...(hits.length ? ['src-dataset-paklaw'] : []),
      'src-punjab-women-property-2021', 'src-act2020-nadra', 'src-dawn-sc-2026'
    ].join(', ')}`
  );

  const qa = await qaCall(contextParts.join('\n\n'), lastUser, locale);

  if (qa) {
    const seen = new Set<string>();
    const sources = qa.citations
      .map((c) => (c.sourceId ? sourceById(c.sourceId) : undefined))
      .filter((s): s is Source => Boolean(s))
      .filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
    return NextResponse.json({
      kind: 'reply',
      reply: qa.reply,
      followUps: qa.followUps,
      sources,
      provider: qa.provider,
      fileRead,
      extracted
    });
  }

  // ── offline terminal: deterministic templates (still useful, still cited) ──
  const off = offlineReply(locale, flow, hits, anatomy);
  const seen = new Set<string>();
  const sources = off.citations
    .map((c) => (c.sourceId ? sourceById(c.sourceId) : undefined))
    .filter((s): s is Source => Boolean(s))
    .filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
  return NextResponse.json({
    kind: 'reply',
    reply: off.reply,
    followUps: off.followUps,
    sources,
    provider: 'offline',
    fileRead,
    extracted
  });
}
