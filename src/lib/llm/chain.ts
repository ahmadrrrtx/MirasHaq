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

/** PII masking BEFORE any prompt leaves the server (security-gate §4: no CNIC in prompts). */
export function maskPii(text: string): string {
  return text
    .replace(/\b\d{5}-\d{7}-\d{1}\b/g, 'XXXXX-XXXXXXX-X') // CNIC dashed
    .replace(/\b\d{13}\b/g, 'XXXXXXXXXXXXX')               // CNIC 13-digit
    .replace(/\b03\d{9}\b/g, '03XXXXXXXXX');               // mobile
}

const REL_GENDER: Record<string, 'M' | 'F'> = {
  wife: 'F', husband: 'M', son: 'M', daughter: 'F', father: 'M', mother: 'F',
  grandfather: 'M', grandmother: 'F', full_brother: 'M', full_sister: 'F',
  paternal_brother: 'M', paternal_sister: 'F', maternal_brother: 'M',
  maternal_sister: 'F', uncle: 'M', cousin: 'M'
};

/**
 * Normalize provider output to the zod contract (Phase 3 fix: prompt-compliant JSON
 * lacks id/gender/assets/estate — without this, EVERY live parse schema-failed to guided entry).
 * Unknown keys are dropped here; callers still run heirGraphSchema as the gate.
 */
export function normalizeGraph(raw: unknown): unknown {
  if (raw === null || typeof raw !== 'object') return raw;
  const g = raw as Record<string, unknown>;
  // Fill MISSING fields only — invalid values pass through so heirGraphSchema can reject them.
  const heirs = Array.isArray(g.heirs)
    ? g.heirs.map((h, i) => {
        const hh = (h && typeof h === 'object' ? h : {}) as Record<string, unknown>;
        const rel = typeof hh.rel === 'string' ? hh.rel : '';
        const out: Record<string, unknown> = { ...hh, rel };
        out.id = typeof hh.id === 'string' && hh.id.length > 0 ? hh.id.slice(0, 64) : rel || `h${i}`;
        // only when MISSING — present-but-invalid must reach the schema and be rejected
        if (!('gender' in hh)) out.gender = REL_GENDER[rel] ?? 'M';
        if (!('count' in hh)) out.count = 1;
        if (!('alive' in hh)) out.alive = true;
        return out;
      })
    : g.heirs; // non-array → untouched → schema rejects (never silently "fixed")
  return {
    marhum: g.marhum && typeof g.marhum === 'object' ? g.marhum : { gender: 'M' },
    heirs,
    assets: Array.isArray(g.assets) ? g.assets : [],
    estate: g.estate && typeof g.estate === 'object' ? g.estate : {},
    jurisdiction: g.jurisdiction ?? 'PUNJAB'
  };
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
// Phase 6.5B: Groq leads, Gemini is the fallback. The Gemini credential in use is
// free tier (20 requests/day) and spends most of the day at 429; Groq answers
// reliably, so it goes first. Both remain in the chain — an outage on either still
// walks to the next provider and finally to the offline deterministic floor.
// Order is overridable with LLM_PROVIDER_ORDER (comma-separated) without a deploy.
function providerOrder(): ProviderId[] {
  const raw = process.env.LLM_PROVIDER_ORDER;
  const fallback: ProviderId[] = ['groq', 'gemini', 'cerebras', 'openrouter', 'offline'];
  if (!raw) return fallback;
  const parsed = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) as ProviderId[];
  const known = parsed.filter((p) => fallback.includes(p));
  if (!known.includes('offline')) known.push('offline');
  return known.length > 1 ? known : fallback;
}

/**
 * Walk the provider chain until one returns parseable text.
 * Callers must zod-validate `graph`; null graph = offline guided-entry fallback (FR-10).
 */
export async function parseWithChain(input: ChainInput): Promise<ChainResult> {
  const started = Date.now();
  const safeInput: ChainInput = { ...input, rawTranscript: maskPii(input.rawTranscript) };
  for (const provider of providerOrder()) {
    if (provider === 'offline') break;
    if (isOpen(provider)) continue;
    const adapter = ADAPTERS[provider];
    if (!adapter) continue; // cerebras/openrouter not configured yet (Phase 1 backlog)
    const raw = await adapter(safeInput);
    if (raw === null) {
      recordFail(provider);
      continue;
    }
    recordOk(provider);
    const parsed = safeJson(raw);
    return { provider, graph: parsed === null ? null : normalizeGraph(parsed), raw, latencyMs: Date.now() - started };
  }
  return { provider: 'offline', graph: null, raw: safeInput.rawTranscript, latencyMs: Date.now() - started };
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
