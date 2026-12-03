// LC gate for knowledge/laws-trilingual.json — plain-language study notes only:
// every entry maps to the verified D1 index, three languages present, no 498,
// and NO number may appear in a summary unless it also appears in the source text
// (digits or spelled-out: "ninety" ≡ 90).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { slugOfAct } from '@/lib/agent-search';

type Entry = {
  key: string;
  heading_roman: string;
  heading_ur: string;
  summary_en: string;
  summary_roman: string;
  summary_ur: string;
};
const doc = JSON.parse(readFileSync('knowledge/laws-trilingual.json', 'utf8')) as {
  _meta: { count: number; disclaimer: string; sourceId: string; generatedBy: string; note: string };
  entries: Entry[];
};
const index = JSON.parse(readFileSync('knowledge/statutes-index.json', 'utf8')) as {
  sections: { act: string; section: string; heading: string; text: string }[];
};
const sourceIds = new Set(
  (JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as { sources: { id: string }[] }).sources.map((s) => s.id)
);

// Phase 6: the slug map lives in ONE place (src/lib/agent-search.ts). A local copy
// here silently mis-slugged every new Act (succession, LA&SC 2020, provincial women's
// property Acts, IDA, G&W) to 'ppc' — the same trap slugOfAct used to have.
const srcByKey = new Map<string, { heading: string; text: string }>();
for (const s of index.sections) {
  srcByKey.set(`${slugOfAct(s.act)}|${s.section}`, { heading: s.heading, text: s.text });
}

const NUM_RE = /\b\d[\d,.]*\b/g;
const WORD: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

function sourceNumbers(text: string): Set<string> {
  const nums = new Set((text.match(NUM_RE) ?? []));
  const low = text.toLowerCase();
  for (const [w, d] of Object.entries(WORD)) if (new RegExp(`\\b${w}\\b`).test(low)) nums.add(String(d));
  for (const [t, td] of Object.entries(TENS)) {
    for (const [u, ud] of Object.entries(WORD)) {
      if (ud < 20 && new RegExp(`\\b${t}[- ]${u}s?\\b`).test(low)) nums.add(String(td + ud));
    }
  }
  return nums;
}

describe('laws-trilingual — LC integrity', () => {
  it('registers meta: count, disclaimer, dataset source, temp-0 generator', () => {
    expect(doc._meta.count).toBeGreaterThanOrEqual(40);
    expect(doc.entries.length).toBe(doc._meta.count);
    expect(doc._meta.disclaimer.toLowerCase()).toContain('not legal advice');
    expect(doc._meta.note.toLowerCase()).toContain('not an official translation');
    expect(sourceIds.has(doc._meta.sourceId)).toBe(true);
    expect(doc._meta.generatedBy).toContain('temperature 0');
  });

  it('every key resolves to a statutes-index section', () => {
    for (const e of doc.entries) {
      expect(srcByKey.has(e.key), e.key).toBe(true);
    }
    expect(doc.entries.filter((e) => e.key.startsWith('mflo|')).length).toBe(11);
  });

  it('three languages present, bounded length, Urdu in Nastaliq script', () => {
    for (const e of doc.entries) {
      for (const f of ['heading_roman', 'heading_ur', 'summary_en', 'summary_roman', 'summary_ur'] as const) {
        const v = e[f];
        expect(v?.length, `${e.key}.${f}`).toBeGreaterThan(2);
        expect(v.length, `${e.key}.${f}`).toBeLessThanOrEqual(420);
      }
      expect(e.summary_ur, e.key).toMatch(/[؀-ۿ]/);
      expect(e.summary_roman, e.key).toMatch(/[a-zA-Z]/);
    }
  });

  it('NEVER mentions the unverified 498 family', () => {
    expect(JSON.stringify(doc)).not.toContain('498');
  });

  it('no number in a summary unless it exists in the source text', () => {
    for (const e of doc.entries) {
      const src = srcByKey.get(e.key)!;
      const allowed = sourceNumbers(`${src.heading} ${src.text}`);
      for (const f of ['summary_en', 'summary_roman', 'summary_ur'] as const) {
        for (const n of (e[f].match(NUM_RE) ?? [])) {
          expect(allowed.has(n), `${e.key}.${f} has ${n} not in source`).toBe(true);
        }
      }
    }
  });
});
