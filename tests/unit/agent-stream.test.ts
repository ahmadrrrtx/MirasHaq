// Streaming contract + laws search + thinking modes (agent-experience v3).
import { describe, it, expect } from 'vitest';
import { createAgentStreamParser } from '@/lib/llm/stream-format';
import { searchLaws, normalizeMode, MODE_CONFIG, searchStatutes, detectFlow } from '@/lib/agent-search';

describe('stream-format — THINK/JSON transform', () => {
  const full =
    'THINK: Checking the daughter share rules.\n' +
    'JSON: {"reply":"**Bottom line:** notice chahiye.\\n1. Step one","followUps":["Punjab?","Kab se?"],"citations":[{"ref":"Act X · s.4","sourceId":"src-punjab-women-property-2021"}]}';

  it('streams thinking then answer deltas, parses tail on finish', () => {
    const p = createAgentStreamParser();
    let thinking = '';
    let answer = '';
    for (let i = 0; i < full.length; i += 7) {
      const out = p.push(full.slice(i, i + 7));
      if (out.thinking) thinking += out.thinking;
      if (out.answer) answer += out.answer;
    }
    const fin = p.finish();
    expect(thinking).toContain('daughter share');
    expect(answer).toContain('Bottom line');
    expect(answer).toContain('Step one');
    expect(fin.reply).toContain('Step one');
    expect(fin.followUps).toEqual(['Punjab?', 'Kab se?']);
    expect(fin.citations[0].sourceId).toBe('src-punjab-women-property-2021');
  });

  it('handles the JSON marker split across chunks and escaped newlines', () => {
    const p = createAgentStreamParser();
    let answer = '';
    const parts = ['THINK: checking…', '\nJS', 'ON: {"reply":"line1\\nline2","followUps":[],"citations":[]}'];
    for (const part of parts) {
      const out = p.push(part);
      if (out.answer) answer += out.answer;
    }
    const fin = p.finish();
    expect(fin.reply).toBe('line1\nline2');
    expect(answer).toContain('line1');
  });

  it('works when the model skips THINK and emits bare JSON', () => {
    const p = createAgentStreamParser();
    p.push('{"reply":"direct answer","followUps":["x"],"citations":[]}');
    const fin = p.finish();
    expect(fin.reply).toBe('direct answer');
    expect(fin.followUps).toEqual(['x']);
  });

  it('falls back to streamed text when JSON is unusable', () => {
    const p = createAgentStreamParser();
    p.push('THINK: hmm\nJSON: {broken');
    const fin = p.finish();
    expect(fin.reply.length).toBeGreaterThan(0);
    expect(fin.citations).toEqual([]);
  });
});

describe('laws search (source search)', () => {
  it('browse: empty query lists an act in order', () => {
    const { results, total } = searchLaws('', { act: 'mflo', limit: 20 });
    expect(total).toBe(11);
    expect(results.length).toBe(11);
    expect(results[0].section).toBe('1');
    expect(results.some((r) => r.section === '4')).toBe(true);
  });

  it('query search finds Polygamy in MFLO with localized variants', () => {
    const { results } = searchLaws('polygamy', { lang: 'ur', limit: 5 });
    const hit = results.find((r) => r.key === 'mflo|6');
    expect(hit).toBeTruthy();
    expect(hit!.headingLocalized.length).toBeGreaterThan(2); // Urdu heading
    expect(hit!.summaryLocalized.length).toBeGreaterThan(2);
  });

  it('act filter + language toggle (roman)', () => {
    const { results } = searchLaws('sale', { act: 'tpa', lang: 'roman', limit: 10 });
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) expect(r.slug).toBe('tpa');
    expect(results.some((r) => /[a-zA-Z]/.test(r.summaryLocalized) || r.summaryLocalized === '')).toBe(true);
  });
});

describe('thinking modes', () => {
  it('normalizeMode defaults to deep and accepts quick/research only', () => {
    expect(normalizeMode('quick')).toBe('quick');
    expect(normalizeMode('research')).toBe('research');
    expect(normalizeMode('deep')).toBe('deep');
    expect(normalizeMode('turbo')).toBe('deep');
    expect(normalizeMode(undefined)).toBe('deep');
    expect(normalizeMode(42)).toBe('deep');
  });

  it('mode config deepens retrieval', () => {
    expect(MODE_CONFIG.quick.k).toBeLessThan(MODE_CONFIG.deep.k);
    expect(MODE_CONFIG.deep.k).toBeLessThan(MODE_CONFIG.research.k);
    expect(MODE_CONFIG.research.tokens).toBeGreaterThan(MODE_CONFIG.quick.tokens);
  });
});

describe('mode-aware retrieval still grounds flows', () => {
  it('rights queries keep flow detection regardless of mode', () => {
    expect(detectFlow('ombudsperson complaint kaise darj karoon')?.id).toBe('woman_property_punjab');
    const deep = searchStatutes('succession certificate MFLO', MODE_CONFIG.deep.k);
    expect(deep.length).toBeGreaterThan(0);
  });
});
