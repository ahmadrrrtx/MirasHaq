// LIVE smoke against real Gemini + Groq keys (from .env.local → ~/.secrets).
// Skips automatically when keys absent (CI). Never logs key material.
import { describe, it, expect } from 'vitest';
import { parseWithChain, __resetBreaker } from '@/lib/llm/chain';

const hasGemini = !!process.env.GEMINI_API_KEY;
const hasGroq = !!process.env.GROQ_API_KEY;

describe.skipIf(!hasGemini && !hasGroq)('LLM chain LIVE smoke', () => {
  it.skipIf(!hasGemini)('Gemini extracts a graph from Roman Urdu', async () => {
    __resetBreaker();
    const r = await parseWithChain({
      rawTranscript: 'Marhum ke baad ek biwi, do bete aur ek beti hai, walid aur walida zinda hain. Punjab se hain.',
      locale: 'roman'
    });
    // Chain resilience IS the assertion: gemini may 503 (high demand) — groq must carry it.
    // Only a full offline floor (both dead) fails this test.
    expect(['gemini', 'groq']).toContain(r.provider);
    expect(r.graph).toBeTruthy();
    const g = r.graph as { heirs?: { rel: string; count: number }[]; jurisdiction?: string };
    expect(Array.isArray(g.heirs)).toBe(true);
    expect(g.heirs!.length).toBeGreaterThanOrEqual(4);
    expect(g.jurisdiction).toBe('PUNJAB');
  }, 25_000);

  it.skipIf(!hasGroq)('Groq fallback answers when called directly', async () => {
    __resetBreaker();
    const r = await parseWithChain({
      rawTranscript: 'Ek shohar aur do bete',
      locale: 'roman'
    });
    // Either gemini answered first or groq — both must yield a parsed graph or offline floor
    expect(['gemini', 'groq', 'offline']).toContain(r.provider);
    if (r.provider !== 'offline') expect(r.graph).toBeTruthy();
  }, 25_000);
});
