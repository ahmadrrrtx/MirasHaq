// Phase 1 (backend/DB) acceptance gates — source-level assertions on the routes
// (route files are server entrypoints; we assert their contracts here) + mask behavior.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { maskPii } from '@/lib/llm/chain';

const read = (p: string) => readFileSync(p, 'utf8');

describe('P1/H2 — /api/agent masks PII server-side on every prompt path', () => {
  const src = read('src/app/api/agent/route.ts');

  it('imports maskPii and defines sanitizeForPrompt with event logging (no number)', () => {
    expect(src).toContain('maskPii');
    expect(src).toContain('function sanitizeForPrompt');
    expect(src).toContain("evt: 'pii_masked'");
    // log payload carries count only — no digit capture group is logged
    expect(src).not.toMatch(/pii_masked[^}]*hits\[0\]/);
  });

  it('sanitizes messages BEFORE lastUser/convo derivation and extracted files before join', () => {
    const iSan = src.indexOf('sanitizeForPrompt(m.text');
    const iLast = src.indexOf('const lastUser');
    const iFlow = src.indexOf('detectFlow(convo)');
    expect(iSan).toBeGreaterThan(-1);
    expect(iSan).toBeLessThan(iLast);      // messages masked first
    expect(iSan).toBeLessThan(iFlow);      // and before any detection/prompt use
    expect(src).toContain("sanitizeForPrompt(`${convo}\\n\\n[Attached files");
  });

  it('maskPii actually kills the canonical CNIC sample', () => {
    const masked = maskPii('my CNIC is 35202-1234567-1');
    expect(masked).not.toContain('35202-1234567-1');
    expect(masked).toContain('XXXXX-XXXXXXX-X');
  });
});

describe('P8 — /api/transcribe goes through Gemini audio with fallback + limits', () => {
  const src = read('src/app/api/transcribe/route.ts');

  it('Gemini inline_data primary, Groq fallback, server-side key only', () => {
    expect(src).toContain('inline_data');
    expect(src).toContain('x-goog-api-key');
    expect(src).toContain('gemini-audio');
    expect(src).toContain('groq-whisper');
    expect(src).toContain('process.env.GROQ_API_KEY');
    expect(src).not.toContain('NEXT_PUBLIC');
  });

  it('5 MB cap + rate limit retained', () => {
    expect(src).toContain('MAX_BYTES = 5_000_000');
    expect(src).toContain('createRateLimit(5, 60_000)');
  });
});

describe('P1 — content/health/metric endpoints', () => {
  it('content route: Firestore first, shape-validated, bundle fallback (R5)', () => {
    const src = read('src/app/api/content/[collection]/route.ts');
    expect(src).toContain('fetchContentDoc');
    expect(src).toContain("source: 'bundle'");
    expect(src).toContain('shapeOk');
  });

  it('content route validates sources shape (id/publisher/url/fetchedAt)', () => {
    const src = read('src/app/api/content/[collection]/route.ts');
    expect(src).toContain('fetchedAt');
  });

  it('health reports version + engine + uptime', () => {
    const src = read('src/app/api/health/route.ts');
    expect(src).toContain('ENGINE_VERSION');
    expect(src).toContain('uptimeSec');
    expect(src).toContain('appVersion');
  });

  it('metric accepts only a ≤40-char slug and writes {event,ts} only — no PII fields', () => {
    const src = read('src/app/api/metric/route.ts');
    expect(src).toContain('EVENT_RE');
    expect(src).toContain("addDoc(collection(handle.db, 'metrics'), { event, ts: Date.now() })");
    expect(src).toContain('stored: false'); // DB-down must not break callers (R5)
  });

  it('firestore.rules: content read-open/seed-stamped, metrics create-only, rest denied', () => {
    const rules = read('firestore.rules');
    expect(rules).toContain("'mirashaq-phase1'");
    expect(rules).toContain('allow create: if request.resource.data.keys().hasOnly');
    expect(rules).toMatch(/match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  });
});

describe('R7 — About page tells the truth about data', () => {
  it('en/roman/ur FAQ no longer claims "no servers"; states server stores public content only', () => {
    const en = read('src/lib/dict-en.ts');
    const i18n = read('src/lib/i18n.ts');
    expect(en).toContain('case data never leaves your device');
    expect(en).toContain('SERVER-side');
    expect(i18n).toContain('Server par sirf public qanooni content');
    expect(i18n).toContain('سرور پر صرف عام قانونی مواد');
    // old overclaim removed
    expect(en).not.toContain('no servers for case data');
  });
});
