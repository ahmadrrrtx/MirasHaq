/**
 * Sprint-3: ready-to-send application drafts + legal-aid knowledge.
 * Deterministic detect/fill — legal-gate scans sourceIds below too.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  detectApplication, detectLegalAid, getApplication, listApplications, buildFallbackDraft
} from '@/lib/applications';
import { buildLegalAidContext } from '@/lib/agent-search';

const readJson = (p: string): Record<string, unknown> =>
  JSON.parse(readFileSync(resolve(process.cwd(), p), 'utf8'));

describe('knowledge/legal-aid.json', () => {
  const data = readJson('knowledge/legal-aid.json') as {
    helplines: { id: string; label: { en: string; ur: string }; number: string; sourceId: string }[];
    orgs: { id: string; name: string; sourceId: string }[];
    routes: { id: string; region: string; sourceId: string }[];
    laws: { name: string; sourceId: string }[];
  };

  it('has verified helplines, orgs and routes', () => {
    expect(data.helplines.length).toBeGreaterThanOrEqual(4);
    expect(data.orgs.length).toBeGreaterThanOrEqual(4);
    expect(data.routes.length).toBeGreaterThanOrEqual(3);
    const numbers = data.helplines.map((h) => h.number);
    expect(numbers).toContain('1043');
    expect(numbers).toContain('1099');
    expect(numbers.join(' ')).toContain('0800-00123');
    for (const r of data.routes) expect(r.region.length).toBeGreaterThan(2);
  });

  it('every sourceId resolves in sources.json (legal-gate)', () => {
    const sources = (readJson('knowledge/sources.json') as { sources: { id: string }[] }).sources;
    const ids = new Set(sources.map((s) => s.id));
    const all = [
      ...data.helplines.map((h) => h.sourceId),
      ...data.orgs.map((o) => o.sourceId),
      ...data.routes.map((r) => r.sourceId),
      ...data.laws.map((l) => l.sourceId)
    ];
    expect(all.length).toBeGreaterThan(10);
    for (const id of all) expect(ids.has(id), `unknown sourceId ${id}`).toBe(true);
  });
});

describe('knowledge/applications.json', () => {
  const data = readJson('knowledge/applications.json') as {
    kinds: {
      id: string; title: { en: string; ur: string }; to: { en: string; ur: string };
      subject: { en: string; ur: string };
      sections: { id: string; heading: { en: string; ur: string }; body: { en: string; ur: string } }[];
      sourceIds: string[];
    }[];
  };

  it('covers the five ready-to-send kinds with trilingual fields', () => {
    const ids = data.kinds.map((k) => k.id);
    expect(ids).toEqual([
      'ombudsperson_complaint', 'legal_notice', 'plain_application',
      'nadra_schedule1_authorization', 'partition_demand_notice'
    ]);
    for (const k of data.kinds) {
      expect(k.sections.length).toBeGreaterThanOrEqual(5);
      expect(k.title.en && k.title.ur).toBeTruthy();
      expect(k.to.en && k.to.ur).toBeTruthy();
      expect(k.subject.en && k.subject.ur).toBeTruthy();
      for (const s of k.sections) {
        expect(s.heading.en && s.heading.ur).toBeTruthy();
        expect(s.body.en && s.body.ur).toBeTruthy();
      }
      expect(k.sourceIds.length).toBeGreaterThan(0);
    }
  });

  it('every sourceId resolves (legal-gate) — no invented sources', () => {
    const ids = new Set((readJson('knowledge/sources.json') as { sources: { id: string }[] }).sources.map((s) => s.id));
    for (const k of data.kinds) for (const id of k.sourceIds) expect(ids.has(id), `unknown ${id}`).toBe(true);
  });

  it('templates carry [___] slots and never invented CNIC/numbers', () => {
    for (const k of data.kinds) {
      const all = k.sections.map((s) => s.body.en).join('\n');
      expect(all).toContain('[___]');
      expect(all).not.toMatch(/\b\d{5,}\b/); // no fake CNIC/khasra digits
      expect(all).not.toMatch(/s\.\s*\d+/);   // no invented section numbers
    }
  });
});

describe('detectApplication', () => {
  it('requires BOTH action and kind words', () => {
    expect(detectApplication('ombudsperson kya hai')).toBeNull(); // no action word
    expect(detectApplication('draft banao')).toBeNull();          // no kind word
    expect(detectApplication('Mere liye ombudsperson complaint ka draft banao')?.id).toBe('ombudsperson_complaint');
    expect(detectApplication('legal notice likh do')?.id).toBe('legal_notice');
    expect(detectApplication('dc ke liye application likho')?.id).toBe('plain_application');
    expect(detectApplication('درخواست لکھ دو')?.id).toBe('plain_application');
    expect(detectApplication('میرا حصہ نہیں ملا')).toBeNull();
  });
});

describe('detectLegalAid', () => {
  it('flags help/office/NGO questions', () => {
    expect(detectLegalAid('free lawyer kahan milega?')).toBe(true);
    expect(detectLegalAid('helpline number chahiye')).toBe(true);
    expect(detectLegalAid('1043 pe call karun?')).toBe(true);
    expect(detectLegalAid('NGOs kaun se hain inheritance ke liye')).toBe(true);
    expect(detectLegalAid('faraid ki sharah batao')).toBe(false);
  });
});

describe('buildFallbackDraft + legal-aid context', () => {
  it('produces a full official structure with slots kept', () => {
    const kind = getApplication('ombudsperson_complaint')!;
    const d = buildFallbackDraft(kind, 'en');
    expect(d.kindId).toBe('ombudsperson_complaint');
    expect(d.body).toContain('[___]');
    expect(d.body).toContain('Complainant');
    expect(d.body).toContain('Verification');
    expect(d.disclaimer.toLowerCase()).toContain('not legal advice');
    expect(d.missing.length).toBeGreaterThan(0);
    const ur = buildFallbackDraft(kind, 'ur');
    expect(ur.body).toContain('[___]');
    expect(ur.body).toContain('تصدیق');
  });

  it('lists all five kinds', () => {
    expect(listApplications().map((k) => k.id)).toEqual([
      'ombudsperson_complaint', 'legal_notice', 'plain_application',
      'nadra_schedule1_authorization', 'partition_demand_notice'
    ]);
  });

  it('legal-aid context includes helplines, routes and sourceIds', () => {
    const ctx = buildLegalAidContext('en');
    expect(ctx).toContain('[LEGAL AID');
    expect(ctx).toContain('1043');
    expect(ctx).toContain('complaints.fospah.gov.pk');
    expect(ctx).toContain('src-punjab-women-property-2021');
    expect(ctx).toContain('not legal advice');
    const ur = buildLegalAidContext('ur');
    expect(ur).toContain('1099');
  });
});
