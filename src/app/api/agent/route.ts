// POST /api/agent — grounded agent turn.
//   · deterministic middleware retrieval (always-inject) + rights flows + doc anatomy
//   · facts → engine parse (never LLM math)   · thinking modes (quick/deep/research)
//   · stream:true → SSE {status → thinking deltas → answer deltas → done}
//   · default (no stream) → single JSON (back-compat for tests/smoke)
// Providers: Groq stream → Gemini → offline templates. Rate limit 10/min/IP. Keys server-side.
import { NextResponse } from 'next/server';
import { createRateLimit } from '@/lib/rate-limit';
import { heirGraphSchema } from '@/lib/schemas';
import { parseWithChain } from '@/lib/llm/chain';
import { agentSystemPrompt } from '@/lib/llm/agent-prompt';
import { extractFiles, MAX_FILES, MAX_B64_CHARS, type FilePart } from '@/lib/llm/vision';
import {
  searchStatutes, detectFlow, detectAnatomy, looksLikeFacts,
  MODE_CONFIG, normalizeMode, type StatuteHit, type ThinkMode
} from '@/lib/agent-search';
import { createAgentStreamParser } from '@/lib/llm/stream-format';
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

function resolveSources(citations: { sourceId?: string }[]): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const c of citations) {
    const s = c.sourceId ? sourceById(c.sourceId) : undefined;
    if (s && !seen.has(s.id)) {
      seen.add(s.id);
      out.push(s);
    }
  }
  return out;
}

function statuteContext(hits: StatuteHit[], excerpt: number): string {
  return hits
    .map((h, i) => `[STATUTE ${i + 1}] ${h.act} · s.${h.section} — ${h.heading}\n${h.text.slice(0, excerpt)}`)
    .join('\n\n');
}

function buildContext(
  locale: Lang | 'roman',
  mode: ThinkMode,
  flow: ReturnType<typeof detectFlow>,
  anatomy: ReturnType<typeof detectAnatomy>,
  hits: StatuteHit[]
): string {
  const cfg = MODE_CONFIG[mode];
  const parts: string[] = [];
  if (flow) {
    const lang = locale === 'ur' ? 'ur' : 'en';
    parts.push(
      `[RIGHTS FLOW — ${flow.id}]\n${flow.title[lang]}\n` +
      flow.steps.map((s, i) => `${i + 1}. ${s[lang]}  [sourceId: ${s.sourceId}]`).join('\n') +
      `\nFollow-up questions you may ask:\n${(flow.followups[lang] ?? []).map((q) => `- ${q}`).join('\n')}`
    );
  }
  if (anatomy) {
    const lang = locale === 'ur' ? 'ur' : 'en';
    parts.push(
      `[DOCUMENT ANATOMY — ${anatomy.id}]\n${anatomy.title[lang]}\n` +
      anatomy.fields.map((f, i) => `${i + 1}. ${f.name}: ${f.purpose[lang]}`).join('\n') +
      `\nUsed for: ${anatomy.usedFor[lang]}\n${DICT[locale === 'roman' ? 'en' : locale].agent.disclaimer}`
    );
  }
  if (hits.length > 0) parts.push(statuteContext(hits, cfg.excerpt));
  parts.push(
    `[ALLOWED SOURCE IDS] ${[
      ...(flow ? flow.steps.map((s) => s.sourceId) : []),
      ...(hits.length ? ['src-dataset-paklaw'] : []),
      'src-punjab-women-property-2021', 'src-act2020-nadra', 'src-dawn-sc-2026'
    ].join(', ')}`
  );
  return parts.join('\n\n');
}

/** Non-stream grounded answer: Gemini → Groq → null. */
async function qaCall(contextBlock: string, userText: string, locale: Lang | 'roman'): Promise<(QaResult & { provider: 'gemini' | 'groq' }) | null> {
  const prompt = agentSystemPrompt(locale) + '\n\nCONTEXT:\n' + contextBlock + '\n\nUSER MESSAGE:\n' + userText;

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
    } catch { /* fall through */ }
  }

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
    } catch { /* offline next */ }
  }
  return null;
}

/** Stream grounded answer through an SSE emitter. Returns provider used. */
async function streamQaCall(
  contextBlock: string,
  userText: string,
  locale: Lang | 'roman',
  mode: ThinkMode,
  emit: (obj: Record<string, unknown>) => void,
  extra: { fileRead?: 'none' | 'ok' | 'failed'; extracted?: string } = {},
  fallback: { followUps: string[]; sources: Source[] } = { followUps: [], sources: [] }
): Promise<'gemini' | 'groq' | 'offline'> {
  const cfg = MODE_CONFIG[mode];
  const prompt =
    agentSystemPrompt(locale, { think: true, tokenBudget: cfg.tokens }) +
    '\n\nCONTEXT:\n' + contextBlock + '\n\nUSER MESSAGE:\n' + userText;
  const parser = createAgentStreamParser();

  // 1) Groq streaming (works today; Gemini quota/demand unstable — fallback below)
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30_000);
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          temperature: 0,
          max_tokens: cfg.tokens,
          stream: true,
          messages: [
            { role: 'system', content: agentSystemPrompt(locale, { think: true, tokenBudget: cfg.tokens }) },
            { role: 'user', content: 'CONTEXT:\n' + contextBlock + '\n\nUSER MESSAGE:\n' + userText }
          ]
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok && res.body) {
        emit({ type: 'status', phase: 'thinking' });
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const payload = line.slice(6).trim();
            if (payload === '[DONE]') continue;
            try {
              const j = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
              const delta = j.choices?.[0]?.delta?.content;
              if (delta) {
                const out = parser.push(delta);
                if (out.thinking) emit({ type: 'thinking', delta: out.thinking });
                if (out.answer) emit({ type: 'answer', delta: out.answer });
              }
            } catch { /* partial line — next chunk */ }
          }
        }
        const fin = parser.finish();
        if (fin.reply) {
          // if streaming missed part of reply, top it up as one delta
          if (!fin.streamedReply || !fin.reply.startsWith(fin.streamedReply.slice(0, 60))) {
            const missing = fin.reply.startsWith(fin.streamedReply) ? fin.reply.slice(fin.streamedReply.length) : fin.reply;
            if (missing && fin.streamedReply) emit({ type: 'answer', delta: missing });
            else if (!fin.streamedReply) emit({ type: 'answer', delta: fin.reply });
          }
          emit({
            type: 'done',
            kind: 'reply',
            followUps: fin.followUps.length ? fin.followUps : fallback.followUps,
            citations: fin.citations,
            sources: fin.citations.length ? resolveSources(fin.citations) : fallback.sources,
            provider: 'groq',
            ...extra
          });
          return 'groq';
        }
        // groq streamed garbage → fall through
      }
    } catch { /* fall through */ }
  }

  // 2) Gemini non-stream (single-chunk through the same parser contract)
  const qa = await qaCall(contextBlock, userText, locale);
  if (qa) {
    emit({ type: 'status', phase: 'thinking' });
    emit({ type: 'thinking', delta: locale === 'ur' ? 'ماخذ جانچ کر جواب تیار کیا۔' : 'Checked sources and prepared the answer.' });
    emit({ type: 'answer', delta: qa.reply });
    emit({
      type: 'done', kind: 'reply',
      followUps: qa.followUps.length ? qa.followUps : fallback.followUps,
      citations: qa.citations,
      sources: qa.citations.length ? resolveSources(qa.citations) : fallback.sources,
      provider: qa.provider, ...extra
    });
    return qa.provider;
  }

  // 3) Offline deterministic template (still streamed in small chunks)
  emit({ type: 'status', phase: 'thinking' });
  const off = offlineReply(locale, detectFlow(userText), searchStatutes(userText, MODE_CONFIG[mode].k), detectAnatomy(userText));
  emit({ type: 'thinking', delta: locale === 'ur' ? 'آن لائن ٹیمپلیٹ — باقاعدہ جواب کے لیے انٹرنیٹ چیک کریں۔' : 'Offline template — connect for the full grounded answer.' });
  const chunks = off.reply.match(/.{1,90}(\s|$)/g) ?? [off.reply];
  for (const c of chunks) {
    emit({ type: 'answer', delta: c });
    await new Promise((r) => setTimeout(r, 40));
  }
  emit({
    type: 'done', kind: 'reply',
    followUps: off.followUps.length ? off.followUps : fallback.followUps,
    citations: off.citations,
    sources: off.citations.length ? resolveSources(off.citations) : fallback.sources,
    provider: 'offline', ...extra
  });
  return 'offline';
}

function offlineReply(
  locale: Lang | 'roman',
  flow: ReturnType<typeof detectFlow>,
  hits: StatuteHit[],
  anatomy: ReturnType<typeof detectAnatomy>
): QaResult {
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

  let body: { messages?: unknown; locale?: unknown; files?: unknown; mode?: unknown; stream?: unknown };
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
  const mode: ThinkMode = normalizeMode(body.mode);
  const wantStream = body.stream === true;

  const files: FilePart[] = Array.isArray(body.files)
    ? body.files.slice(0, MAX_FILES).map((f) => f as Partial<FilePart>).filter((f): f is FilePart =>
        typeof f?.mime === 'string' && typeof f?.b64 === 'string' &&
        f.b64.length <= MAX_B64_CHARS &&
        ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(f.mime))
    : [];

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
  const cfg = MODE_CONFIG[mode];
  const hits = searchStatutes(convo, cfg.k);

  // priority: rights flow / anatomy answers beat fact-parsing
  const factsLikely = looksLikeFacts(convo) && !anatomy && !flow;
  const flowId: string | null = flow?.id ?? null;

  const sseHeaders = {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  };

  const fbLang = locale === 'ur' ? 'ur' : 'en';
  const fallback = {
    followUps: flow ? (flow.followups[fbLang] ?? []).slice(0, 2) : [],
    sources: flow
      ? Array.from(new Set(flow.steps.map((s) => s.sourceId)))
          .map((id) => sourceById(id))
          .filter((s): s is Source => Boolean(s))
      : hits.length
        ? [sourceById('src-dataset-paklaw')].filter((s): s is Source => Boolean(s))
        : []
  };

  if (wantStream) {
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const enc = new TextEncoder();
        const emit = (obj: Record<string, unknown>) => {
          try {
            controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
          } catch { /* closed */ }
        };
        try {
          if (factsLikely) {
            emit({ type: 'status', phase: 'retrieving', found: hits.length, flow: null, mode });
            const parsed = await parseWithChain({ rawTranscript: convo, locale: locale === 'roman' ? 'roman' : locale });
            let graph: unknown = null;
            if (parsed.graph) {
              const safe = heirGraphSchema.safeParse(parsed.graph);
              if (safe.success && safe.data.heirs.filter((h) => h.alive).length > 0) graph = safe.data;
            }
            if (graph) {
              emit({ type: 'done', kind: 'graph', graph, provider: parsed.provider, fileRead, extracted });
            } else {
              // fall back to a grounded reply
              emit({ type: 'status', phase: 'retrieving', found: hits.length, flow: flowId, mode });
              await streamQaCall(buildContext(locale, mode, flow, anatomy, hits), lastUser, locale, mode, emit, { fileRead, extracted }, fallback);
            }
            return;
          }
          emit({ type: 'status', phase: 'retrieving', found: hits.length, flow: flowId, mode });
          await streamQaCall(buildContext(locale, mode, flow, anatomy, hits), lastUser, locale, mode, emit, { fileRead, extracted }, fallback);
        } catch {
          emit({ type: 'error', code: 'internal' });
        } finally {
          try { controller.close(); } catch { /* already closed */ }
        }
      }
    });
    return new Response(stream, { headers: sseHeaders });
  }

  // ── non-stream: facts → engine (never LLM math) ──
  if (factsLikely) {
    const parsed = await parseWithChain({ rawTranscript: convo, locale: locale === 'roman' ? 'roman' : locale });
    if (parsed.graph) {
      const safe = heirGraphSchema.safeParse(parsed.graph);
      if (safe.success) {
        const alive = safe.data.heirs.filter((h) => h.alive);
        if (alive.length > 0) {
          return NextResponse.json({ kind: 'graph', graph: safe.data, provider: parsed.provider, fileRead, extracted });
        }
      }
    }
  }

  const contextBlock = buildContext(locale, mode, flow, anatomy, hits);
  const qa = await qaCall(contextBlock, lastUser, locale);
  if (qa) {
    return NextResponse.json({
      kind: 'reply', reply: qa.reply,
      followUps: qa.followUps.length ? qa.followUps : fallback.followUps,
      sources: qa.citations.length ? resolveSources(qa.citations) : fallback.sources,
      provider: qa.provider, fileRead, extracted
    });
  }
  const off = offlineReply(locale, flow, hits, anatomy);
  return NextResponse.json({
    kind: 'reply', reply: off.reply,
    followUps: off.followUps.length ? off.followUps : fallback.followUps,
    sources: off.citations.length ? resolveSources(off.citations) : fallback.sources,
    provider: 'offline', fileRead, extracted
  });
}
