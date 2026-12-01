// PRD §7 acceptance guards — offline floor + copy completeness (no live network).
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { computeShares } from '@/engine/faraid';
import { DEMO_GRAPH } from '@/lib/demo';
import { REL_LIST, REL_LABELS } from '@/lib/labels';

describe('PRD §7 — offline + guards', () => {
  it('report API never imports the LLM chain (offline floor by construction)', () => {
    const src = readFileSync('src/app/api/report/route.ts', 'utf8');
    expect(src).not.toMatch(/from ['"]@\/lib\/llm/);
    expect(src).not.toMatch(/GEMINI_API_KEY|GROQ_API_KEY/);
  });

  it('transcribe route: whisper model + key from env only, no literal secrets', () => {
    const src = readFileSync('src/app/api/transcribe/route.ts', 'utf8');
    expect(src).toContain('whisper-large-v3-turbo');
    expect(src).toContain('process.env.GROQ_API_KEY');
    expect(src).not.toMatch(/gsk_[A-Za-z0-9]|sk-[A-Za-z0-9]{10}/);
  });

  it('engine computes with all LLM env vars cleared', () => {
    const gem = process.env.GEMINI_API_KEY;
    const gr = process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const r = computeShares(DEMO_GRAPH);
      expect(r.shares.length).toBeGreaterThanOrEqual(4);
      expect(r.disclaimerId).toBe('mirashaq-disclaimer-v1');
      const wife = r.shares.find((s) => s.heirId === 'wife')!;
      expect(`${wife.fraction!.n}/${wife.fraction!.d}`).toBe('1/8');
    } finally {
      if (gem !== undefined) process.env.GEMINI_API_KEY = gem;
      if (gr !== undefined) process.env.GROQ_API_KEY = gr;
    }
  });

  it('every selectable heir has en + urdu + roman labels (copy deck)', () => {
    for (const rel of REL_LIST) {
      const l = REL_LABELS[rel];
      expect(l, rel).toBeTruthy();
      expect(l.en.length, rel).toBeGreaterThan(0);
      expect(l.urdu.length, rel).toBeGreaterThan(0);
      expect(l.roman.length, rel).toBeGreaterThan(0);
    }
  });
});
