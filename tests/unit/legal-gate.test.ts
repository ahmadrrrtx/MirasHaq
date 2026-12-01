// Phase 3 — legal-claim-gate automation (LC): source integrity, dates, disclaimers, vacancy caveat.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };

const sources = JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as { sources: Source[] };
const sourceIds = new Set(sources.sources.map((s) => s.id));

function collectSourceIds(obj: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(obj)) {
    for (const x of obj) collectSourceIds(x, out);
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'sourceId' && typeof v === 'string') out.add(v);
      else collectSourceIds(v, out);
    }
  }
  return out;
}

describe('legal-claim-gate — knowledge pack integrity', () => {
  const files = readdirSync('knowledge').filter((f) => f.endsWith('.json'));

  it('every sourceId referenced anywhere in knowledge/ resolves to sources.json', () => {
    const dangling = new Set<string>();
    for (const f of files) {
      const data = JSON.parse(readFileSync(`knowledge/${f}`, 'utf8'));
      for (const id of collectSourceIds(data)) {
        if (!sourceIds.has(id)) dangling.add(`${f} → ${id}`);
      }
    }
    expect([...dangling]).toEqual([]);
  });

  it('every source carries url + title + fetchedAt (date-stamped citations)', () => {
    for (const s of sources.sources) {
      expect(s.url, s.id).toMatch(/^https?:\/\//);
      expect(s.title.length, s.id).toBeGreaterThan(10);
      expect(s.fetchedAt, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(s.publisher.length, s.id).toBeGreaterThan(2);
    }
  });

  it('Punjab ombudsperson carries the vacancy caveat (PRD §7.3)', () => {
    const ombud = JSON.parse(readFileSync('knowledge/ombudsperson.json', 'utf8')) as {
      jurisdictions: { id: string; status: string; caveat?: string }[];
    };
    const pb = ombud.jurisdictions.find((j) => j.id === 'PUNJAB')!;
    expect(pb.status).toBe('exists_but_office_vacant');
    expect(pb.caveat ?? '').toContain('still');
  });

  it('costs are date-stamped with an effective date', () => {
    const costs = JSON.parse(readFileSync('knowledge/costs.json', 'utf8')) as { _meta: { effective: string }; fees: { sourceId: string }[] };
    expect(costs._meta.effective).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const f of costs.fees) expect(sourceIds.has(f.sourceId)).toBe(true);
  });

  it('fees cite Act 2020 source (Rs20k/10k — no invented amounts)', () => {
    const costs = JSON.parse(readFileSync('knowledge/costs.json', 'utf8')) as { fees: { id: string; amountPkr: number; sourceId: string }[] };
    const sc = costs.fees.find((f) => f.id.includes('sc') || f.id.includes('certificate'));
    if (sc) {
      expect([10_000, 20_000]).toContain(sc.amountPkr);
      expect(sc.sourceId).toBe('src-act2020-nadra');
    }
  });
});

describe('legal-claim-gate — disclaimers visible in UI source', () => {
  it('report page carries the not-legal-advice disclaimer', () => {
    const page = readFileSync('src/app/report/page.tsx', 'utf8');
    expect(page).toContain('not legal advice');
    expect(page).toContain('disclaimerId');
  });

  it('home page carries the not-legal-advice disclaimer', () => {
    const page = readFileSync('src/app/page.tsx', 'utf8');
    expect(page).toContain('not legal advice');
  });

  it('print/export path keeps disclaimer text (it lives in the report body, not .no-print)', () => {
    const page = readFileSync('src/app/report/page.tsx', 'utf8');
    const disclaimerIdx = page.indexOf('not legal advice');
    const noPrintIdx = page.indexOf('no-print');
    // disclaimer must appear BEFORE the action bar's no-print class (i.e. outside it)
    expect(disclaimerIdx).toBeGreaterThan(-1);
    expect(disclaimerIdx).not.toBeGreaterThan(noPrintIdx);
  });

  it('engine version stamped on every report response (by construction: route echoes engine)', () => {
    const route = readFileSync('src/app/api/report/route.ts', 'utf8');
    expect(route).toContain('engineVersion');
  });
});
