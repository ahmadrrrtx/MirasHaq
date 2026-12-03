// Phase 6 — the Research-mode guide pipeline: deterministic outline + retrieval,
// a prompt that carries ONLY pack passages, and a strict cite-or-flag gate.
// The point of these tests is the negative space: a claim that invents a number,
// cites a passage it was not given, or cites a source that does not exist must be
// flagged — never quietly rendered into a guide.
import { describe, it, expect } from 'vitest';
import {
  buildOutline, retrieve, draftPrompt, citationCheck, offlineDraft, DRAFTABLE_SLUGS
} from '@/lib/guides/draft-pipeline';

describe('guide draft pipeline — outline + retrieval are deterministic', () => {
  it('every guide slug can be outlined, with stable section ids', () => {
    for (const slug of DRAFTABLE_SLUGS) {
      const o = buildOutline(slug);
      expect(o.map((s) => s.id)).toEqual(['overview', 'who', 'legal', 'steps', 'costs', 'traps']);
      expect(o.every((s) => s.ask.length > 10 && s.query.length > 5)).toBe(true);
    }
  });

  it('uses guide-specific retrieval terms where the brief has them', () => {
    const women = buildOutline('women-remedies');
    expect(women.find((s) => s.id === 'legal')!.query).toMatch(/ombudsperson/);
    const intiqal = buildOutline('intiqal-punjab');
    expect(intiqal.find((s) => s.id === 'legal')!.query).toMatch(/mutation/);
  });

  it('retrieval returns statute passages with source + fetch date, no duplicates', () => {
    const p = retrieve('sc-certificate');
    expect(p.length).toBeGreaterThanOrEqual(5);
    const keys = p.map((x) => `${x.sourceId}|${x.ref}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const x of p) {
      expect(x.sourceId).toMatch(/^src-/);
      expect(x.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(x.text.length).toBeGreaterThan(20);
    }
    expect(p.some((x) => x.sourceId === 'src-succession-act-1925' || x.sourceId === 'src-act2020-nadra')).toBe(true);
  });

  it('same slug in, same passages out (no sampling)', () => {
    expect(JSON.stringify(retrieve('women-remedies'))).toBe(JSON.stringify(retrieve('women-remedies')));
  });

  it('the prompt carries outline + passages only — nothing else can leak in', () => {
    const passages = retrieve('intiqal-punjab');
    const prompt = draftPrompt('intiqal-punjab', passages);
    expect(prompt).toContain('Use ONLY the numbered passages');
    for (const [i] of passages.entries()) expect(prompt).toContain(`[P${i + 1}]`);
    expect(prompt).not.toMatch(/CNIC/i); // the sampling instruction is about documents, never a number
  });
});

describe('guide draft pipeline — citation gate (cite or flag)', () => {
  const passages = retrieve('sc-certificate');

  it('a claim tagged with a passage it was given is verified', () => {
    const claim = `The petition states the value of the debts and securities. [P1]`;
    const [c] = citationCheck([{ text: claim }], passages);
    expect(c.status).toBe('verified');
    expect(c.sourceIds).toEqual([passages[0].sourceId]);
    expect(c.text).not.toMatch(/\[P1\]/);
  });

  it('a sentence with no tag is flagged, not silently kept', () => {
    const [c] = citationCheck([{ text: 'You should file next Tuesday.' }], passages);
    expect(c.status).toBe('unsourced');
    expect(c.issues.join(' ')).toMatch(/no citation tag/);
  });

  it('a tag outside the retrieved set is flagged', () => {
    const [c] = citationCheck([{ text: 'Fees are fixed. [P99]' }], passages);
    expect(c.status).toBe('unsourced');
    expect(c.issues.join(' ')).toMatch(/P99/);
  });

  it('an invented source id is flagged', () => {
    const [c] = citationCheck([{ text: 'Per the Act. [src-invented-2030]' }], passages);
    expect(c.status).toBe('unsourced');
    expect(c.issues.join(' ')).toMatch(/unknown source/);
  });

  it('a number that is not in the cited passage is flagged', () => {
    const [c] = citationCheck([{ text: 'The fee is 999,999 rupees. [P1]' }], passages);
    expect(c.status).toBe('unsourced');
    expect(c.issues.join(' ')).toMatch(/number 999,999 not in the cited passage/);
  });

  it('a number that IS in the cited passage passes', () => {
    const withNumber = passages.findIndex((p) => /\d/.test(p.text));
    expect(withNumber).toBeGreaterThanOrEqual(0);
    const n = (passages[withNumber].text.match(/\b\d[\d,.]*\b/) ?? [])[0];
    const [c] = citationCheck([{ text: `The Act says ${n}. [P${withNumber + 1}]` }], passages);
    expect(c.status).toBe('verified');
  });

  it('multiple tags are all resolved and reported', () => {
    const [c] = citationCheck([{ text: 'Two things are true. [P1] [P2]' }], passages);
    const expected = Array.from(new Set([passages[0].sourceId, passages[1].sourceId]));
    expect(c.sourceIds).toEqual(expected);
    expect(c.issues).toEqual([]);
  });

  it('empty claims are flagged rather than dropped silently', () => {
    const [c] = citationCheck([{ text: '   ' }], passages);
    expect(c.status).toBe('unsourced');
    expect(c.issues).toContain('empty claim');
  });
});

describe('guide draft pipeline — offline floor never invents', () => {
  it('offline draft is made only of tagged passages, and passes the gate', () => {
    const passages = retrieve('intiqal-punjab');
    const claims = offlineDraft('intiqal-punjab', passages);
    expect(claims.length).toBeGreaterThan(0);
    const checked = citationCheck(claims, passages);
    expect(checked.every((c) => c.status === 'verified')).toBe(true);
  });
});
