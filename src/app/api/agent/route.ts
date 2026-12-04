// POST /api/agent — grounded agent turn.
//   · deterministic middleware retrieval (always-inject) + rights flows + doc anatomy
//   · facts → engine parse (never LLM math)   · thinking modes (quick/deep/research)
//   · stream:true → SSE {status → thinking deltas → answer deltas → done}
//   · default (no stream) → single JSON (back-compat for tests/smoke)
// Providers: Groq stream → Gemini → offline templates. Rate limit 10/min/IP. Keys server-side.
import { NextResponse } from 'next/server';
import { createRateLimit } from '@/lib/rate-limit';
import { heirGraphSchema } from '@/lib/schemas';
import { parseWithChain, maskPii } from '@/lib/llm/chain';
import { agentSystemPrompt } from '@/lib/llm/agent-prompt';
import { extractFiles, MAX_FILES, MAX_B64_CHARS, type FilePart } from '@/lib/llm/vision';
import {
  searchStatutes, detectFlow, detectAnatomy, looksLikeFacts, buildLegalAidContext,
  MODE_CONFIG, normalizeMode, type StatuteHit, type ThinkMode
} from '@/lib/agent-search';
import { detectApplication, detectLegalAid, buildFallbackDraft, type Draft, type AppKind } from '@/lib/applications';
import { createAgentStreamParser } from '@/lib/llm/stream-format';
import sourcesPkg from '@k/sources.json';
import { DICT, type Lang } from '@/lib/i18n';
import { SLOT_IDS } from '@/lib/case-facts';
import { analyse, composeAnswer, flowForIntent, type Analysis } from '@/lib/agent-answer';
import {
  buildOutline, retrieve, draftPrompt, citationCheck, offlineDraft, DRAFTABLE_SLUGS
} from '@/lib/guides/draft-pipeline';

const rateLimit = createRateLimit(10, 60_000);
// Guide drafting is a heavier, separate action — its own (stricter) budget.
const guideRateLimit = createRateLimit(4, 60_000);

/** R2: mask CNIC/mobile-like patterns before ANY provider/detection path sees text.
 * Logs only the event + pattern count — never the number itself. */
const PII_RE = /\b\d{5}-\d{7}-\d{1}\b|\b\d{13}\b|\b03\d{9}\b/g;
function sanitizeForPrompt(text: string, ctx: string): string {
  const out = maskPii(text);
  const hits = text.match(PII_RE);
  if (hits && hits.length > 0) {
    console.log(JSON.stringify({ evt: 'pii_masked', ctx, patterns: hits.length, ts: new Date().toISOString() }));
  }
  return out;
}

type ClientMsg = { role: 'user' | 'agent'; text: string };
type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };
/** Phase-3 tool record (plan §3): name = real action id, detail = real result numbers (R4). */
type ToolCall = { name: string; detail: string; ok?: boolean };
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


/** Phase 6.5C: the ONE next-step button the reply ends with (F2c) — mirrors the client rail tabs. */
const NEXT_STEP_TAB: Record<'process' | 'shares' | 'papers' | 'answer', 'route' | 'shares' | 'drafts' | 'case'> = {
  process: 'route',
  shares: 'shares',
  papers: 'drafts',
  answer: 'case'
};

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
      `\nUsed for: ${anatomy.usedFor[lang]}\n${DICT[locale].agent.disclaimer}`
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

/** Guide drafting: temperature 0, JSON out, prompt is outline + passages ONLY (R4). */
async function guideDraftCall(prompt: string): Promise<{ claims: { section?: string; text: string }[]; provider: 'gemini' | 'groq' } | null> {
  const parse = (raw: string) => {
    try {
      const j = JSON.parse(raw) as { claims?: unknown };
      const claims = (Array.isArray(j.claims) ? j.claims : [])
        .filter((c): c is { section?: string; text: string } => !!c && typeof (c as { text?: unknown }).text === 'string')
        .map((c) => ({ section: typeof c.section === 'string' ? c.section : undefined, text: c.text }));
      return claims.length > 0 ? claims : null;
    } catch {
      return null;
    }
  };

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25_000);
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          temperature: 0,
          max_tokens: 1200,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: 'You are a careful legal-writing assistant. You may only use the supplied passages.' },
            { role: 'user', content: prompt }
          ]
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const claims = parse(data.choices?.[0]?.message?.content ?? '');
        if (claims) return { claims, provider: 'groq' };
      }
    } catch { /* fall through */ }
  }

  const gemKey = process.env.GEMINI_API_KEY;
  if (gemKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), GEMINI_TIMEOUT);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.8-flash'}:generateContent?key=${gemKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 1200, responseMimeType: 'application/json' }
          }),
          signal: ctrl.signal
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const claims = parse(data.candidates?.[0]?.content?.parts?.[0]?.text ?? '');
        if (claims) return { claims, provider: 'gemini' };
      }
    } catch { /* offline next */ }
  }
  return null;
}


/**
 * Phase 6.5C — the analysis we are willing to show the client (F1/F4/F5/F8).
 * Only enumerated, whitelisted fields leave the server: no raw user text.
 */
function publicAnalysis(a: Analysis): Record<string, unknown> {
  return {
    register: a.register,
    place: a.place,
    province: a.province,
    respondent: a.respondent,
    intent: a.intent,
    deaths: a.deaths,
    assetKinds: a.assetKinds,
    docs: a.docsMentioned,
    heirClassGaps: a.heirClassGaps,
    missingQuestion: a.missingQuestion ? { text: a.missingQuestion.text, chips: a.missingQuestion.chips ?? [] } : null
  };
}

type GraphIn = {
  heirs: { rel: string; gender: string; count: number; alive: boolean }[];
};

/**
 * R1: this only LABELS what the deterministic engine will compute — no math here.
 * "PROVISIONAL" means a whole heir class is still unknown, so the number shown is
 * the result on the heirs named so far (F5), never a final distribution.
 */
function summariseGraph(
  g: GraphIn,
  provisional: boolean,
  gaps: string[],
  lang: 'en' | 'ur'
): { heirCount: number; sum: number; lines: string[]; provisional: boolean; provisionalReasons: string[] } {
  const lines = g.heirs
    .filter((h) => h.alive && h.count > 0)
    .map((h) => `${h.count > 1 ? `${h.count}× ` : ''}${h.rel}`);
  const reasonMap: Record<string, { en: string; ur: string }> = {
    spouse: { en: 'spouse (widow/widower) not stated', ur: 'شریکِ حیات (بیوہ/رنڈوا) نہیں بتایا گیا' },
    children: { en: 'all children not stated', ur: 'تمام اولاد نہیں بتائی گئی' },
    parents: { en: 'parents of the deceased not stated', ur: 'مرحوم کے والدین نہیں بتائے گئے' },
    siblings: { en: 'brothers/sisters (asaba) not stated', ur: 'بھائی/بہنیں (عصبہ) نہیں بتائے گئے' },
    grandparents: { en: 'grandparents not stated', ur: 'دادا/دادی نہیں بتائے گئے' }
  };
  const provisionalReasons = gaps.map((gp) => reasonMap[gp]?.[lang] ?? gp);
  return {
    heirCount: g.heirs.filter((h) => h.alive).length,
    sum: 1,
    lines: lines.length > 0 ? lines : [lang === 'ur' ? 'کوئی وارث نہیں' : 'no heirs named'],
    provisional,
    provisionalReasons
  };
}

/** One deterministic closing for a model answer that forgot to cite or to suggest a step. */
function mergeComposed(
  base: { followUps: string[]; citations: { ref: string; sourceId?: string }[] },
  composed: { followUps: string[]; citations: { ref: string; sourceId: string }[] }
): { followUps: string[]; citations: { ref: string; sourceId?: string }[] } {
  // keep the model's follow-ups when it produced any, else ask the deterministic question
  const followUps = base.followUps.length ? base.followUps : composed.followUps;
  // sources: the model's citations win; when it cited nothing we MUST still cite (W5)
  const citations = base.citations.length ? base.citations : composed.citations;
  return { followUps, citations };
}

/** ComposedReply already names sources as `sources`; the merge helper wants `citations`. */
function composedTailAsCitations(c: { followUps: string[]; sources: { ref: string; sourceId: string }[] }) {
  return { followUps: c.followUps, citations: c.sources };
}

/** Stream grounded answer through an SSE emitter. Returns provider used. */
async function streamQaCall(
  contextBlock: string,
  userText: string,
  locale: Lang | 'roman',
  mode: ThinkMode,
  emit: (obj: Record<string, unknown>) => void,
  extra: { fileRead?: 'none' | 'ok' | 'failed'; extracted?: string; tools?: ToolCall[] } = {},
  fallback: { followUps: string[]; sources: Source[] } = { followUps: [], sources: [] },
  composed?: {
    reply: string;
    followUps: string[];
    citations: { ref: string; sourceId: string }[];
    analysis: Record<string, unknown>;
    nextStep: { id: string; label: string; tab: string };
  }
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
        // An empty/garbled stream must NOT win over a deterministic answer (F2):
        // treat "no reply text" as a provider failure and fall through.
        if (fin.reply && fin.reply.trim().length > 0) {
          // if streaming missed part of reply, top it up as one delta
          if (!fin.streamedReply || !fin.reply.startsWith(fin.streamedReply.slice(0, 60))) {
            const missing = fin.reply.startsWith(fin.streamedReply) ? fin.reply.slice(fin.streamedReply.length) : fin.reply;
            if (missing && fin.streamedReply) emit({ type: 'answer', delta: missing });
            else if (!fin.streamedReply) emit({ type: 'answer', delta: fin.reply });
          }
          const merged = composed
            ? mergeComposed({ followUps: fin.followUps, citations: fin.citations }, composed)
            : { followUps: fin.followUps, citations: fin.citations };
          const fu = merged.followUps.length ? merged.followUps : fallback.followUps;
          emit({
            type: 'done',
            kind: 'reply',
            followUps: fu,
            citations: merged.citations,
            sources: merged.citations.length ? resolveSources(merged.citations) : fallback.sources,
            provider: 'groq',
            ...(composed ? { analysis: composed.analysis, nextStep: composed.nextStep } : {}),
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
    const merged = composed
      ? mergeComposed({ followUps: qa.followUps, citations: qa.citations }, composed)
      : { followUps: qa.followUps, citations: qa.citations };
    const fu = merged.followUps.length ? merged.followUps : fallback.followUps;
    emit({
      type: 'done', kind: 'reply',
      followUps: fu,
      citations: merged.citations,
      sources: merged.citations.length ? resolveSources(merged.citations) : fallback.sources,
      provider: qa.provider,
      ...(composed ? { analysis: composed.analysis, nextStep: composed.nextStep } : {}),
      ...extra
    });
    return qa.provider;
  }

  // 3) Offline deterministic template (still streamed in small chunks)
  emit({ type: 'status', phase: 'thinking' });
  // 6.5C: when the provider floor is reached, the composed deterministic answer is
  // still an ANSWER (contract a/b/c) — it must not be replaced by a bare law echo.
  const deterministic = composed
    ? { reply: composed.reply, followUps: composed.followUps, citations: composed.citations }
    : null;
  const off = deterministic ?? offlineReply(locale, detectFlow(userText), searchStatutes(userText, MODE_CONFIG[mode].k), detectAnatomy(userText));
  emit({ type: 'thinking', delta: locale === 'ur' ? 'آن لائن ٹیمپلیٹ — باقاعدہ جواب کے لیے انٹرنیٹ چیک کریں۔' : 'Offline template — connect for the full grounded answer.' });
  const chunks = off.reply.match(/.{1,90}(\s|$)/g) ?? [off.reply];
  for (const c of chunks) {
    emit({ type: 'answer', delta: c });
    await new Promise((r) => setTimeout(r, 40));
  }
  const mergedOff = composed
    ? mergeComposed({ followUps: off.followUps, citations: off.citations }, composed)
    : { followUps: off.followUps, citations: off.citations };
  const fuOff = mergedOff.followUps.length ? mergedOff.followUps : fallback.followUps;
  emit({
    type: 'done', kind: 'reply',
    reply: off.reply.slice(0, 2500),
    followUps: fuOff,
    citations: mergedOff.citations,
    sources: mergedOff.citations.length ? resolveSources(mergedOff.citations) : fallback.sources,
    provider: 'offline',
    ...(composed ? { analysis: composed.analysis, nextStep: composed.nextStep } : {}),
    ...extra
  });
  return 'offline';
}

// ── Ready-to-send application drafts (sprint-3) ──────────────────────────────
type DraftFill = { body: string; missing: string[] } | null;

function serializeTemplate(kind: AppKind): string {
  const parts = [
    `TITLE: ${kind.title.en}`,
    `WHEN: ${kind.when.en}`,
    `TO:\n${kind.to.en}`,
    `SUBJECT:\n${kind.subject.en}`,
    ...kind.sections.map((s) => `${s.heading.en}\n${s.body.en}`),
    `PROCESS NOTE: ${kind.processNote.en}`
  ];
  return parts.join('\n---\n');
}

/** LLM fill (temp 0, official structure kept, no invented facts) → null on failure. */
async function draftCall(kind: AppKind, convo: string, locale: Lang | 'roman'): Promise<{ fill: DraftFill; provider: 'gemini' | 'groq' | null }> {
  const ur = locale === 'ur';
  const prompt =
    'You are preparing a ready-to-send application for a Pakistani user. ' +
    'Fill ONLY with facts present in the conversation. Keep every heading exactly as given. ' +
    'Each unfilled slot stays as [___]. Never invent names, CNIC numbers, dates, money, or law sections. ' +
    (ur ? 'Write the body in natural Roman Urdu; keep official headings exactly as given. ' : '') +
    'Return ONLY JSON {"body":"<full application text>","missing":["<short description of each remaining slot>"]}.\n\n' +
    'TEMPLATE:\n' + serializeTemplate(kind) + '\n\nCONVERSATION:\n' + convo.slice(-3000);

  const gemKey = process.env.GEMINI_API_KEY;
  if (gemKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 16_000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.8-flash'}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gemKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 3000, responseMimeType: 'application/json' }
          }),
          signal: ctrl.signal
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const raw = data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? '').join('') ?? '';
        const fill = parseDraftFill(raw);
        if (fill) return { fill, provider: 'gemini' };
      }
    } catch { /* next */ }
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25_000);
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          temperature: 0,
          max_tokens: 3000,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const fill = parseDraftFill(data.choices?.[0]?.message?.content ?? '');
        if (fill) return { fill, provider: 'groq' };
      }
    } catch { /* offline next */ }
  }
  return { fill: null, provider: null };
}

function parseDraftFill(raw: string): DraftFill {
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(cleaned) as { body?: unknown; missing?: unknown };
    if (typeof parsed.body !== 'string' || parsed.body.trim().length < 200) return null;
    const missing = Array.isArray(parsed.missing)
      ? parsed.missing.filter((x): x is string => typeof x === 'string').slice(0, 20)
      : [];
    return { body: parsed.body.trim().slice(0, 14000), missing };
  } catch {
    return null;
  }
}

function composeDraft(kind: AppKind, fill: DraftFill, locale: Lang | 'roman'): Draft {
  const lang = locale === 'ur' ? 'ur' : 'en';
  const base = fill
    ? { kindId: kind.id, title: kind.title[lang], when: kind.when[lang], processNote: kind.processNote[lang], body: fill.body, missing: fill.missing }
    : (() => { const f = buildFallbackDraft(kind, lang); return { kindId: f.kindId, title: f.title, when: f.when, processNote: f.processNote, body: f.body, missing: f.missing }; })();
  return {
    ...base,
    missing: base.missing.length ? base.missing : ['[___]'],
    disclaimer: 'Educational draft — not legal advice. Verify facts and confirm the current official format before sending.'
  };
}

function draftFollowUps(locale: Lang | 'roman'): string[] {
  return locale === 'ur'
    ? ['ڈرافٹ میں چیک کریں: کیا سارے [___] بھر گئے؟', 'اگلا قدم: دفتر میں جمع کریں، یا عدالت مدنی کے بارے میں پوچھیں؟']
    : ['Check the draft — are all [___] filled in?', 'Next step: submit it, or ask about the civil-court route?'];
}

function offlineReply(
  locale: Lang | 'roman',
  flow: ReturnType<typeof detectFlow>,
  hits: StatuteHit[],
  anatomy: ReturnType<typeof detectAnatomy>
): QaResult {
  const t = DICT[locale];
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

  let body: { messages?: unknown; locale?: unknown; files?: unknown; mode?: unknown; stream?: unknown; slots?: unknown; guideDraft?: unknown; knownRels?: unknown; answeredQuestions?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  // ---- Research mode: guide drafting (brief §2). Never publishes, never invents. ----
  // outline → retrieve (deterministic) → model writes ONLY from the retrieved passages →
  // citation-check every sentence → hand back for a human review tick. Rate-limited apart
  // from chat, and the response says plainly that nothing is published.
  if (body.guideDraft) {
    if (!guideRateLimit(ip)) return NextResponse.json({ error: 'rate_limited', retryInSec: 60 }, { status: 429 });
    const req2 = body.guideDraft as { slug?: unknown; locale?: unknown; provider?: unknown };
    const slug = typeof req2.slug === 'string' ? req2.slug : '';
    if (!DRAFTABLE_SLUGS.includes(slug)) return NextResponse.json({ error: 'unknown_slug' }, { status: 400 });
    const locale = req2.locale === 'ur' ? 'ur' : 'en';

    const outline = buildOutline(slug);
    const passages = retrieve(slug);
    const prompt = draftPrompt(slug, passages, locale);

    let claims: { section?: string; text: string }[] = [];
    let used: 'gemini' | 'groq' | 'offline' = 'offline';
    const gen = await guideDraftCall(prompt);
    if (gen) {
      claims = gen.claims;
      used = gen.provider;
    }
    if (claims.length === 0) claims = offlineDraft(slug, passages);
    const checked = citationCheck(claims, passages);
    const verified = checked.filter((c) => c.status === 'verified').length;

    return NextResponse.json({
      ok: true,
      publish: false,
      needsHumanReview: true,
      slug,
      provider: used,
      outline: outline.map((o) => ({ id: o.id, heading: o.heading })),
      passages: passages.map((p, i) => ({ tag: `P${i + 1}`, sourceId: p.sourceId, ref: p.ref, fetchedAt: p.fetchedAt })),
      claims: checked,
      stats: { claims: checked.length, verified, unsourced: checked.length - verified },
      note: 'Draft only. Every sentence carries the passage it came from; unsourced sentences are flagged, not hidden. A human must review and tick before anything is published — this endpoint never writes to the guide bundle.'
    });
  }

  const messages: ClientMsg[] = Array.isArray(body.messages)
    ? body.messages
        .slice(-12)
        .map((m) => m as Partial<ClientMsg>)
        .filter((m): m is ClientMsg => (m.role === 'user' || m.role === 'agent') && typeof m.text === 'string')
    : [];
  // R2 enforce server-side (even if the client is tampered): mask BEFORE lastUser/convo/prompt use.
  for (const m of messages) m.text = sanitizeForPrompt(m.text, 'agent.message');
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
      // extracted facts come from model OCR — mask again before they join any prompt path
      convo = sanitizeForPrompt(`${convo}\n\n[Attached files — extracted facts]\n${out}`.slice(0, 5500), 'agent.extracted');
    } else {
      fileRead = 'failed';
    }
  }

  const flow = detectFlow(convo);
  const anatomy = !flow ? detectAnatomy(convo) : null;
  const cfg = MODE_CONFIG[mode];
  const hits = searchStatutes(convo, cfg.k);
  const appKind = detectApplication(convo);
  const aidBlock = detectLegalAid(convo) ? '\n\n' + buildLegalAidContext(locale === 'ur' ? 'ur' : 'en') : '';
  let ctxBlock = buildContext(locale, mode, flow, anatomy, hits) + aidBlock;

  // Phase-3 slot intake (plan §5): client sends real known/missing counts —
  // the agent must ask ONLY for missing facts, never re-ask known ones.
  // R2: missing[] is whitelist-only (slot ids) — never raw client text.
  const slotsIn = body.slots && typeof body.slots === 'object' ? body.slots as { known?: unknown; missing?: unknown } : null;
  if (slotsIn && typeof slotsIn.known === 'number' && Array.isArray(slotsIn.missing)) {
    const missing = slotsIn.missing
      .filter((m): m is string => typeof m === 'string' && (SLOT_IDS as readonly string[]).includes(m))
      .slice(0, 9);
    ctxBlock += `\n\n[CASE SLOTS] ${Math.max(0, Math.min(9, Math.round(slotsIn.known)))}/9 facts known. Missing: ${missing.join(', ') || 'none'}. Ask ONLY about the missing facts — one question at a time; never re-ask what is already known.`;
  }

  // Real tool records (R4 — every entry derives from an actual call):
  // law_check ← searchStatutes hits; faraid_engine.compute ← computeShares;
  // draft_renderer ← detectApplication kindId.
  const lawTools: ToolCall[] = hits.length > 0
    ? [{
        name: 'law_check',
        detail: `${hits[0].act} · ss.${[...new Set(hits.map((h) => h.section))].slice(0, 4).join(',')} [S${SOURCES.findIndex((s) => s.id === 'src-dataset-paklaw') + 1}] · ${hits.length} hit${hits.length > 1 ? 's' : ''}`,
        ok: true
      }]
    : [];

  // ── Agentic answer layer (Phase 6.5C) ──────────────────────────────────────
  // The router used to stop at "this looks like facts" and emit a bare graph — no
  // answer. Every turn now runs the situation analysis first, so the graph branch
  // always carries a real reply, sources and ONE next step (F2 contract).
  const knownRels = Array.isArray(body.knownRels)
    ? (body.knownRels as unknown[]).filter((r): r is string => typeof r === 'string').slice(0, 20)
    : [];
  // F8: the client echoes back the questions it has already shown the user, so the
  // agent asks the NEXT missing fact instead of repeating itself every turn.
  const answeredQuestions = Array.isArray(body.answeredQuestions)
    ? (body.answeredQuestions as unknown[]).filter((q): q is string => typeof q === 'string').slice(-8)
    : [];
  const analysis: Analysis = analyse(convo, knownRels, answeredQuestions);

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
          // F3: Fast answer mode is an answer. No draft is prepared here, so no
          // "Prepared a draft" card can appear without a real artifact.
          if (appKind && mode !== 'quick') {
            emit({ type: 'status', phase: 'retrieving', found: 0, flow: null, mode });
            emit({ type: 'status', phase: 'thinking', found: 1, flow: null, mode });
            emit({
              type: 'thinking',
              delta: locale === 'ur'
                ? 'آفیشل ٹیمپلیٹ سے ڈرافٹ تیار ہو رہا ہے — صرف معلومات کی گفتگو سے بھری جائے گی۔'
                : 'Preparing the draft from the official template — filling only facts from our conversation.'
            });
            const { fill, provider } = await draftCall(appKind, convo, locale);
            const draft = composeDraft(appKind, fill, locale);
            emit({ type: 'status', phase: 'answering', found: 1, flow: null, mode, kind: 'draft' });
            const lines = draft.body.split('\n');
            for (const l of lines) {
              emit({ type: 'answer', delta: l + '\n' });
              await new Promise((r) => setTimeout(r, 18));
            }
            const draftCitations = appKind.sourceIds.map((id) => ({ ref: sourceById(id)?.title ?? id, sourceId: id }));
            emit({
              type: 'done', kind: 'draft', draft,
              followUps: draftFollowUps(locale),
              citations: draftCitations,
              sources: resolveSources(draftCitations),
              provider: provider ?? 'offline', fileRead, extracted,
              tools: [
                ...lawTools,
                { name: 'draft_renderer', detail: appKind.id, ok: true }
              ]
            });
            return;
          }
          if (factsLikely) {
            emit({ type: 'status', phase: 'retrieving', found: hits.length, flow: null, mode });

            // Quick (Fast answer) mode is an ANSWER, not a computation: no extra
            // model parse, no law check, no draft — just the deterministic answer
            // with the single most important missing question (F3/F5/F6).
            if (mode === 'quick') {
              const composed = composeAnswer({ text: convo, analysis });
              for (const line of composed.reply.split('\n')) {
                emit({ type: 'answer', delta: line + '\n' });
              }
              emit({
                type: 'done', kind: 'reply', reply: composed.reply,
                followUps: composed.followUps,
                citations: composed.sources,
                sources: resolveSources(composed.sources),
                provider: 'offline', fileRead, extracted,
                analysis: publicAnalysis(analysis),
                nextStep: { id: composed.nextStep.id, label: composed.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composed.nextStep.id] },
                tools: []
              });
              return;
            }

            const parsed = await parseWithChain({ rawTranscript: convo, locale: locale === 'roman' ? 'roman' : locale });
            let graph: { heirs: unknown[] } | null = null;
            if (parsed.graph) {
              const safe = heirGraphSchema.safeParse(parsed.graph);
              if (safe.success && safe.data.heirs.filter((h) => h.alive).length > 0) graph = safe.data;
            }
            if (graph) {
              // The graph is PROVISIONAL whenever a whole heir class is still unknown (F5):
              // the engine math is untouched, but the label must say what was assumed.
              const g = graph as { heirs: { rel: string; gender: string; count: number; alive: boolean }[] };
              const provisional = analysis.heirClassGaps.length > 0;
              const composed = composeAnswer({
                text: convo,
                analysis,
                graphSummary: summariseGraph(g, provisional, analysis.heirClassGaps, locale === 'ur' ? 'ur' : 'en')
              });
              for (const line of composed.reply.split('\n')) {
                emit({ type: 'answer', delta: line + '\n' });
              }
              emit({
                type: 'done', kind: 'graph', graph,
                reply: composed.reply,
                followUps: composed.followUps,
                citations: composed.sources,
                sources: resolveSources(composed.sources),
                provider: parsed.provider, fileRead, extracted,
                analysis: publicAnalysis(analysis),
                nextStep: { id: composed.nextStep.id, label: composed.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composed.nextStep.id] },
                // R4: only real calls are shown as tool cards.
                tools: [{ name: 'parse_graph', detail: `${g.heirs.length} heirs · zod ok`, ok: true }, ...lawTools]
              });
            } else {
              // No graph from the model chain → still answer from the deterministic layer
              // (F2): the turn must never end on a law-hit echo with no reply.
              emit({ type: 'status', phase: 'retrieving', found: hits.length, flow: flowId, mode });
              const composedFlat = composeAnswer({ text: convo, analysis });
              await streamQaCall(ctxBlock, lastUser, locale, mode, emit, { fileRead, extracted, tools: lawTools }, fallback, {
                reply: composedFlat.reply,
                followUps: composedFlat.followUps,
                citations: composedFlat.sources,
                analysis: publicAnalysis(analysis),
                nextStep: { id: composedFlat.nextStep.id, label: composedFlat.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composedFlat.nextStep.id] }
              });
            }
            return;
          }
          emit({ type: 'status', phase: 'retrieving', found: hits.length, flow: flowId, mode });
          // (F2) Even the general path ends with a deterministic answer + ONE next step.
          const composed = composeAnswer({ text: convo, analysis });
          await streamQaCall(ctxBlock, lastUser, locale, mode, emit, { fileRead, extracted, tools: lawTools }, fallback, {
            reply: composed.reply,
            followUps: composed.followUps,
            citations: composed.sources,
            analysis: publicAnalysis(analysis),
            nextStep: { id: composed.nextStep.id, label: composed.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composed.nextStep.id] }
          });
        } catch {
          emit({ type: 'error', code: 'internal' });
        } finally {
          try { controller.close(); } catch { /* already closed */ }
        }
      }
    });
    return new Response(stream, { headers: sseHeaders });
  }

  // ── non-stream: application draft (never in Fast answer mode — F3) ──
  if (appKind && mode !== 'quick') {
    const { fill, provider } = await draftCall(appKind, convo, locale);
    const draft = composeDraft(appKind, fill, locale);
    const draftCitations = appKind.sourceIds.map((id) => ({ ref: sourceById(id)?.title ?? id, sourceId: id }));
    return NextResponse.json({
      kind: 'draft', draft,
      followUps: draftFollowUps(locale),
      sources: resolveSources(draftCitations),
      provider: provider ?? 'offline', fileRead, extracted,
      tools: [...lawTools, { name: 'draft_renderer', detail: appKind.id, ok: true }]
    });
  }

  // ── non-stream: facts → engine (never LLM math) ──
  if (factsLikely) {
    if (mode === 'quick') {
      const composed = composeAnswer({ text: convo, analysis });
      return NextResponse.json({
        kind: 'reply', reply: composed.reply,
        followUps: composed.followUps,
        citations: composed.sources,
        sources: resolveSources(composed.sources),
        provider: 'offline', fileRead, extracted,
        analysis: publicAnalysis(analysis),
        nextStep: { id: composed.nextStep.id, label: composed.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composed.nextStep.id] },
        tools: []
      });
    }
    const parsed = await parseWithChain({ rawTranscript: convo, locale: locale === 'roman' ? 'roman' : locale });
    if (parsed.graph) {
      const safe = heirGraphSchema.safeParse(parsed.graph);
      if (safe.success) {
        const alive = safe.data.heirs.filter((h) => h.alive);
        if (alive.length > 0) {
          const provisional = analysis.heirClassGaps.length > 0;
          const composed = composeAnswer({
            text: convo,
            analysis,
            graphSummary: summariseGraph(safe.data as unknown as GraphIn, provisional, analysis.heirClassGaps, locale === 'ur' ? 'ur' : 'en')
          });
          return NextResponse.json({
            kind: 'graph', graph: safe.data,
            reply: composed.reply,
            followUps: composed.followUps,
            citations: composed.sources,
            sources: resolveSources(composed.sources),
            provider: parsed.provider, fileRead, extracted,
            analysis: publicAnalysis(analysis),
            nextStep: { id: composed.nextStep.id, label: composed.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composed.nextStep.id] },
            tools: [{ name: 'parse_graph', detail: `${safe.data.heirs.length} heirs · zod ok`, ok: true }, ...lawTools]
          });
        }
      }
    }
  }

  const composedTail = composeAnswer({ text: convo, analysis });
  const tailMeta = {
    analysis: publicAnalysis(analysis),
    nextStep: { id: composedTail.nextStep.id, label: composedTail.nextStep.label[locale === 'ur' ? 'ur' : locale === 'roman' ? 'roman' : 'en'], tab: NEXT_STEP_TAB[composedTail.nextStep.id] }
  };
  const qa = await qaCall(ctxBlock, lastUser, locale);
  if (qa) {
    const merged = mergeComposed({ followUps: qa.followUps, citations: qa.citations }, composedTailAsCitations(composedTail));
    return NextResponse.json({
      kind: 'reply', reply: qa.reply,
      followUps: merged.followUps.length ? merged.followUps : fallback.followUps,
      sources: merged.citations.length ? resolveSources(merged.citations) : fallback.sources,
      provider: qa.provider, fileRead, extracted, tools: lawTools, ...tailMeta
    });
  }
  // F2: when the provider floor is reached the composed deterministic answer IS the
  // answer — a bare statute echo is what produced the production complaint.
  const off = {
    reply: composedTail.reply,
    followUps: composedTail.followUps,
    citations: composedTail.sources
  };
  const mergedOff = mergeComposed({ followUps: off.followUps, citations: off.citations }, composedTailAsCitations(composedTail));
  return NextResponse.json({
    kind: 'reply', reply: off.reply,
    followUps: mergedOff.followUps.length ? mergedOff.followUps : fallback.followUps,
    sources: mergedOff.citations.length ? resolveSources(mergedOff.citations) : fallback.sources,
    provider: 'offline', fileRead, extracted, tools: lawTools, ...tailMeta
  });
}
