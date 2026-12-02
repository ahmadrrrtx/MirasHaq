// Agent corpus gates (plan-agent-great §5): statute index, rights flows,
// doc anatomy, retrieval + intent detection — LC before every statute ships.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { searchStatutes, detectFlow, detectAnatomy, looksLikeFacts } from '@/lib/agent-search';
import { agentSystemPrompt } from '@/lib/llm/agent-prompt';

type Source = { id: string };
const sourceIds = new Set(
  (JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as { sources: Source[] }).sources.map((s) => s.id)
);
const index = JSON.parse(readFileSync('knowledge/statutes-index.json', 'utf8')) as {
  _meta: { sourceId: string; license: string; files: { file: string; sha256: string }[] };
  sections: { act: string; section: string; heading: string; text: string }[];
};
const flows = JSON.parse(readFileSync('knowledge/agent-flows.json', 'utf8')) as {
  _meta: { disclaimer: string };
  flows: {
    id: string;
    title: { en: string; ur: string };
    triggers: { en: string[]; ur: string[]; roman: string[] };
    followups: { en: string[]; ur: string[] };
    steps: { en: string; ur: string; sourceId: string }[];
    next: { label: { en: string; ur: string }; href: string }[];
  }[];
};
const anatomy = JSON.parse(readFileSync('knowledge/doc-anatomy.json', 'utf8')) as {
  _meta: { disclaimer: string };
  kinds: { id: string; fields: { name: string }[]; usedFor: { en: string; ur: string } }[];
};

describe('agent corpus — statutes index (D1 verified dataset)', () => {
  it('registers its dataset source and license', () => {
    expect(sourceIds.has(index._meta.sourceId)).toBe(true);
    expect(index._meta.license).toBe('CC-BY-4.0');
    for (const f of index._meta.files) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('has a substantive section-level corpus', () => {
    expect(index.sections.length).toBeGreaterThanOrEqual(500);
    const mflo = index.sections.filter((s) => s.act.includes('Muslim Family Laws'));
    expect(mflo.length).toBeGreaterThanOrEqual(10);
    expect(mflo.some((s) => s.section === '4' && /succession/i.test(s.heading))).toBe(true);
    expect(index.sections.some((s) => s.act.includes('Transfer of Property'))).toBe(true);
  });

  it('PPC 498 family is ABSENT and never cited (press figures unverified)', () => {
    // LC red line: D1 PPC CSV has no 498-A/498-C text — ship no numbers from it.
    expect(index.sections.filter((s) => s.section.startsWith('498'))).toEqual([]);
    const prompt = agentSystemPrompt('en');
    expect(prompt).toContain('498-A/498-C are NOT in the corpus');
  });

  it('every section row is well-formed', () => {
    for (const s of index.sections) {
      expect(s.act.length).toBeGreaterThan(2);
      expect(s.section.length).toBeGreaterThan(0);
      expect(s.text.length).toBeGreaterThan(20);
    }
  });
});

describe('agent corpus — rights flows', () => {
  it('ships the woman-property centerpiece flow', () => {
    const w = flows.flows.find((f) => f.id === 'woman_property_punjab');
    expect(w).toBeTruthy();
    expect(w!.steps.length).toBeGreaterThanOrEqual(4);
    expect(w!.steps.some((s) => s.sourceId === 'src-punjab-women-property-2021' || s.sourceId.includes('women'))).toBe(true);
    expect(w!.followups.en.length).toBeGreaterThanOrEqual(1);
    expect(w!.followups.ur.length).toBeGreaterThanOrEqual(1);
  });

  it('every flow: bilingual steps, valid sourceIds, unique ids, next links', () => {
    const ids = new Set(flows.flows.map((f) => f.id));
    expect(ids.size).toBe(flows.flows.length);
    expect(flows.flows.length).toBeGreaterThanOrEqual(5);
    for (const f of flows.flows) {
      expect(f.steps.length).toBeGreaterThanOrEqual(2);
      expect(f.title.en.length).toBeGreaterThan(3);
      expect(f.title.ur.length).toBeGreaterThan(3);
      expect(f.triggers.en.length + f.triggers.ur.length + f.triggers.roman.length).toBeGreaterThanOrEqual(3);
      for (const s of f.steps) {
        expect(sourceIds.has(s.sourceId), `${f.id} → ${s.sourceId}`).toBe(true);
        expect(s.en.length).toBeGreaterThan(20);
        expect(s.ur.length).toBeGreaterThan(5);
      }
      for (const n of f.next) expect(n.href.startsWith('/')).toBe(true);
    }
    expect(flows._meta.disclaimer.toLowerCase()).toContain('not legal advice');
  });

  it('daughter flow carries notice-before-waiver + SC non-delay sources', () => {
    const d = flows.flows.find((f) => f.id === 'daughter_denied_share')!;
    const srcs = d.steps.map((s) => s.sourceId);
    expect(srcs).toContain('src-dawn-sc-2026');
    expect(srcs.some((s) => s.includes('women') || s.includes('legum'))).toBe(true);
  });
});

describe('agent corpus — document anatomy', () => {
  it('five kinds, structural fields only, disclaimers present', () => {
    expect(anatomy.kinds.map((k) => k.id).sort()).toEqual(
      ['affidavit', 'intiqal_file', 'legal_notice', 'ombudsperson_complaint', 'succession_petition']
    );
    for (const k of anatomy.kinds) {
      expect(k.fields.length).toBeGreaterThanOrEqual(4);
      expect(k.usedFor.en.length).toBeGreaterThan(10);
      expect(k.usedFor.ur.length).toBeGreaterThan(5);
    }
    expect(anatomy._meta.disclaimer.toLowerCase()).toContain('not legal advice');
  });
});

describe('agent retrieval + intent (deterministic middleware)', () => {
  it('statute search finds MFLO succession for an inheritance query', () => {
    const hits = searchStatutes('daughter inheritance succession share MFLO', 3);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].act).toContain('Muslim Family Laws');
    expect(hits[0].text.length).toBeGreaterThan(30);
  });

  it('statute search finds transfer/property sections for a property query', () => {
    const hits = searchStatutes('transfer of property sale immovable', 3);
    expect(hits.some((h) => h.act.includes('Transfer of Property'))).toBe(true);
  });

  it('flow detection: roman + English + Urdu triggers', () => {
    expect(detectFlow('property wapis chahiye, share nahi diya')?.id).toBe('woman_property_punjab');
    expect(detectFlow('beti ka hissa nahi mila')?.id).toBe('daughter_denied_share');
    expect(detectFlow('بیوی کو حصہ نہیں ملا')?.id).toBe('widow_denied');
    expect(detectFlow('bank is not releasing the account')?.id).toBe('bank_denied');
    expect(detectFlow('tell me a joke')).toBeNull();
  });

  it('anatomy detection', () => {
    expect(detectAnatomy('how to draft a legal notice')?.id).toBe('legal_notice');
    expect(detectAnatomy('intiqal file ke documents')?.id).toBe('intiqal_file');
    expect(detectAnatomy('compute shares')).toBeNull();
  });

  it('facts detector: kin words route to the engine path', () => {
    expect(looksLikeFacts('marhum ke 4 bete the aur 1 beti')).toBe(true);
    expect(looksLikeFacts('what is a succession certificate')).toBe(false);
  });

  it('system prompt is LC-safe: disclaimer, no-invent rule, citations-only', () => {
    for (const loc of ['en', 'ur', 'roman'] as const) {
      const p = agentSystemPrompt(loc);
      expect(p).toContain('NEVER invent');
      expect(p).toContain('ONLY the facts');
      if (loc === 'ur') expect(p).toContain('قانونی مشورہ نہیں');
      else expect(p).toContain('not legal advice');
    }
  });
});
