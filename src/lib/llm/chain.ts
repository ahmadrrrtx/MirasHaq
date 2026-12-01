// LLM provider chain (research/03 §E): Gemini → Groq → offline terminal.
// NEVER computes shares/fees — parses text into HeirGraph + explains engine output only.
// Keys live server-side ONLY (process.env, sourced from .secrets/mirashaq.env via .env.local symlink).

export type ProviderId = 'gemini' | 'groq' | 'cerebras' | 'openrouter' | 'offline';

export interface ChainInput {
  rawTranscript: string;
  locale: 'en' | 'ur' | 'roman';
}

export interface ChainResult {
  provider: ProviderId;
  graph: unknown; // zod-validated by caller (heirGraphSchema)
  raw: string;
  latencyMs: number;
}

const TIMEOUTS: Record<string, number> = { gemini: 8000, groq: 5000, cerebras: 5000, openrouter: 5000 };

/** Circuit breaker: after 3 consecutive failures a provider opens for 60s. */
const breaker = new Map<ProviderId, { fails: number; openUntil: number }>();
const BREAKER_THRESHOLD = 3;
const BREAKER_MS = 60_000;

function isOpen(id: ProviderId): boolean {
  const b = breaker.get(id);
  return !!b && b.openUntil > Date.now();
}
function recordFail(id: ProviderId): void {
  const b = breaker.get(id) ?? { fails: 0, openUntil: 0 };
  b.fails += 1;
  if (b.fails >= BREAKER_THRESHOLD) {
    b.openUntil = Date.now() + BREAKER_MS;
    b.fails = 0;
  }
  breaker.set(id, b);
}
function recordOk(id: ProviderId): void {
  breaker.set(id, { fails: 0, openUntil: 0 });
}

/** Test hook: reset breaker state between cases. */
export function __resetBreaker(): void {
  breaker.clear();
}

export const EXTRACTION_PROMPT = `You extract an Islamic-inheritance family graph from the user's text (Roman Urdu, Urdu, or English). Reply ONLY with compact JSON, no markdown, matching exactly:
{"marhum":{"gender":"M"|"F"},"heirs":[{"rel":"REL","count":N,"alive":true}],"jurisdiction":"ICT"|"PUNJAB"|"SINDH"|"KPK"}
rel enum (only these): wife,husband,son,daughter,father,mother,grandfather,grandmother,full_brother,full_sister,paternal_brother,paternal_sister,maternal_brother,maternal_sister,uncle,cousin
Rules: biwi/biwe→wife · shohar→husband · beta→son · beti→daughter · walid/abbu/chacha/taya→father/uncle as appropriate · walida/maa→mother · dada→grandfather · dadi/nani→grandmother · bhai/dewar→full_brother · behen/nanad→full_sister · chacha/taya ka beta→cousin. Mama/khala and in-laws (damaad, ghar jamai) do NOT inherit — omit them. Counts 1-99. Only living heirs. Default jurisdiction PUNJAB if unclear; default marhum gender M if unclear. No other text.`;

async function withTimeout<T>(p: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await p(ctrl.signal);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(input: ChainInput): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  return withTimeout(async (signal) => {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${EXTRACTION_PROMPT}\n\nUser text:\n${input.rawTranscript}` }] }],
          generationConfig: { temperature: 0, responseMimeType: 'application/json' }
        })
      }
    );
    if (!res.ok) return null; // 429/503 → next provider (chain floor: offline)
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  }, TIMEOUTS.gemini);
}

async function callGroq(input: ChainInput): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
  return withTimeout(async (signal) => {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: EXTRACTION_PROMPT },
          { role: 'user', content: input.rawTranscript }
        ]
      })
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? null;
  }, TIMEOUTS.groq);
}

const ADAPTERS: Record<string, (i: ChainInput) => Promise<string | null>> = {
  gemini: callGemini,
  groq: callGroq
};
const ORDER: ProviderId[] = ['gemini', 'groq', 'cerebras', 'openrouter', 'offline'];

/**
 * Walk the provider chain until one returns parseable text.
 * Callers must zod-validate `graph`; null graph = offline guided-entry fallback (FR-10).
 */
export async function parseWithChain(input: ChainInput): Promise<ChainResult> {
  const started = Date.now();
  for (const provider of ORDER) {
    if (provider === 'offline') break;
    if (isOpen(provider)) continue;
    const adapter = ADAPTERS[provider];
    if (!adapter) continue; // cerebras/openrouter not configured yet (Phase 1 backlog)
    const raw = await adapter(input);
    if (raw === null) {
      recordFail(provider);
      continue;
    }
    recordOk(provider);
    return { provider, graph: safeJson(raw), raw, latencyMs: Date.now() - started };
  }
  return { provider: 'offline', graph: null, raw: input.rawTranscript, latencyMs: Date.now() - started };
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
