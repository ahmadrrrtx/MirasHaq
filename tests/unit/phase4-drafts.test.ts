/**
 * Phase-4 drafts gates (brief §1–§3, ACCEPTANCE golden properties):
 *  - template schema (versioned, valid, Firestore-shape-checkable)
 *  - renderer: fills knowns, explicit instructions for unknowns, ZERO vague
 *    [___] blanks, NEVER invents a fact (R4), fractions engine-only
 *  - citations inside every template: statute refs + source IDs + fetch dates
 *  - footer: engine version, template version, source IDs, date, disclaimer
 *  - 2-page pagination per template (en + ur)
 *  - i18n drafts namespace parity + case-store roundtrip
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderTemplate, paginate, type RenderCtx } from '@/lib/drafts/render';
import { isDraftTemplate, isTemplateBundle, type DraftTemplate } from '@/lib/drafts/schema';
import { DEMO_FACTS, DEMO_GRAPH } from '@/lib/demo-case';
import { EMPTY_FACTS } from '@/lib/case-facts';
import { computeShares } from '@/engine/faraid';
import { ENGINE_VERSION } from '@/engine/faraid';
import { DICT } from '@/lib/i18n';
import { saveCase, loadCase, clearCase } from '@/lib/case-store';

const bundle = JSON.parse(readFileSync('knowledge/draft-templates.json', 'utf8')) as unknown;
const templates = (bundle as { templates: DraftTemplate[] }).templates;

const demoCtx = (): RenderCtx => ({ facts: DEMO_FACTS, graph: DEMO_GRAPH, now: new Date('2026-12-03T00:00:00Z') });
const LANGS = ['en', 'ur'] as const;

describe('template schema (brief §1)', () => {
  it('bundle validates and carries 4 versioned templates', () => {
    expect(isTemplateBundle(bundle)).toBe(true);
    expect(templates).toHaveLength(4);
    expect(templates.map((t) => t.id).sort()).toEqual([
      'intiqal-virasat-pack',
      'nadra-sc-loa-pack',
      'punjab-ombudsperson-complaint',
      'succession-petition-372'
    ]);
  });

  it('every template has the full schema with sources + fetch dates', () => {
    for (const t of templates) {
      expect(isDraftTemplate(t)).toBe(true);
      expect(t.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(t.title_en.length).toBeGreaterThan(10);
      expect(t.title_ur).toMatch(/[؀-ۿ]/);
      expect(t.authority.length).toBeGreaterThan(5);
      expect(t.statute_refs.length).toBeGreaterThanOrEqual(2);
      expect(t.required_slots.length).toBeGreaterThanOrEqual(3);
      expect(t.body_blocks.length).toBeGreaterThanOrEqual(8);
      expect(t.attachments.length).toBeGreaterThanOrEqual(2);
      expect(t.warnings.length).toBeGreaterThanOrEqual(1);
      expect(t.sources.length).toBeGreaterThanOrEqual(2);
      for (const s of t.sources) expect(s.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // Statute refs must render INSIDE the document (meta block), not just metadata.
      expect(t.body_blocks.some((blk) => blk.type === 'meta' && blk.which === 'statutes')).toBe(true);
      expect(t.process_note.en.length).toBeGreaterThan(20);
      expect(t.process_note.ur).toMatch(/[؀-ۿ]/);
    }
  });

  it('rejects a vandalized template (read-time validation, R5)', () => {
    expect(isDraftTemplate({ id: 'x' })).toBe(false);
    expect(isDraftTemplate({ ...(templates[0] as object), version: 42 })).toBe(false);
    expect(isTemplateBundle({ templates: [] })).toBe(false);
  });
});

describe('renderer — golden acceptance properties (brief §ACCEPTANCE)', () => {
  for (const t of templates) {
    for (const lang of LANGS) {
      it(`${t.id} [${lang}]: zero vague blanks, no unresolved tokens`, () => {
        const out = renderTemplate(t, demoCtx(), lang);
        // No [___]-style blanks EVER (known data filled; unknowns explicit).
        expect(out.plainText).not.toMatch(/\[_+\]/);
        // No leftover {{tokens}} — every token resolved or became an instruction.
        expect(out.plainText).not.toMatch(/\{\{/);
        // Explicit instructions use the required format.
        for (const f of out.fillIns) {
          expect(f.instruction).toMatch(/^\[[^\]]+: (fill before filing|فائلنگ سے پہلے بھریں) — [^\]]+\]$/);
        }
      });

      it(`${t.id} [${lang}]: share fractions come from the engine only`, () => {
        const out = renderTemplate(t, demoCtx(), lang);
        const engineFracs = computeShares(DEMO_GRAPH).shares
          .filter((s) => !s.blocked && s.fraction)
          .map((s) => `${s.fraction!.n}/${s.fraction!.d}`);
        const seen = [...new Set(out.plainText.match(/\b\d+\/\d+\b/g) ?? [])];
        expect(seen.length).toBeGreaterThanOrEqual(3);
        for (const f of seen) expect(engineFracs).toContain(f);
      });

      it(`${t.id} [${lang}]: statute refs + source IDs + fetch dates inside the document`, () => {
        const out = renderTemplate(t, demoCtx(), lang);
        expect(out.statuteRefs.length).toBeGreaterThanOrEqual(2);
        for (const s of out.sources) {
          expect(out.plainText).toContain(s.id);
          expect(out.plainText).toContain(s.fetchedAt);
        }
        // At least one statute reference verifiably present in the body.
        const firstRef = out.statuteRefs[0].split('—')[0].trim();
        expect(out.plainText).toContain(firstRef.slice(0, 24));
      });

      it(`${t.id} [${lang}]: footer = engine + template version + source IDs + date + disclaimer`, () => {
        const out = renderTemplate(t, demoCtx(), lang);
        expect(out.footerLine).toContain(ENGINE_VERSION);
        expect(out.footerLine).toContain(`v${t.version}`);
        expect(out.footerLine).toContain(t.sources[0].id);
        expect(out.footerLine).toContain('2026-12-03');
        expect(out.footerLine).toContain(lang === 'en' ? 'verify before filing' : 'تصدیق کریں');
        expect(out.footerLine.toLowerCase()).toContain(lang === 'en' ? 'not legal advice' : 'قانونی مشورہ نہیں');
      });

      it(`${t.id} [${lang}]: paginates to a clean 2-page A4 split`, () => {
        const out = renderTemplate(t, demoCtx(), lang);
        const pages = paginate(out.blocks);
        expect(pages).toHaveLength(2);
        expect(pages[0].length).toBeGreaterThan(0);
        expect(pages[1].length).toBeGreaterThan(0);
      });
    }
  }
});

describe('renderer — R4: never invents a fact', () => {
  it('empty case → every known-data field becomes an explicit instruction, nothing fabricated', () => {
    const empty: RenderCtx = { facts: EMPTY_FACTS, graph: null, now: new Date('2026-12-03T00:00:00Z') };
    for (const t of templates) {
      const out = renderTemplate(t, empty, 'en');
      expect(out.plainText).not.toMatch(/\[_+\]/);
      expect(out.plainText).not.toMatch(/\{\{/);
      // No demo data leaks into an empty-case render.
      expect(out.plainText).not.toContain('Late Muhammad Aslam');
      expect(out.plainText).not.toContain('14-08-2026');
      expect(out.plainText).not.toContain('850,000');
      // Fractions without a graph → instruction, never a guessed number.
      expect(out.plainText).not.toMatch(/\b1\/8\b/);
      expect(out.plainText).toContain('compute shares in the workspace first');
      expect(out.fillIns.length).toBeGreaterThan(5);
    }
  });

  it('fill-in for CNIC uses the brief example wording (masked for privacy)', () => {
    const t = templates.find((x) => x.id === 'nadra-sc-loa-pack')!;
    const out = renderTemplate(t, demoCtx(), 'en');
    expect(out.plainText).toContain('[CNIC: fill before filing — masked for privacy — never stored]');
  });

  it('T3 prayer cites s.8 market rent and the office-status warning with source', () => {
    const t = templates.find((x) => x.id === 'punjab-ombudsperson-complaint')!;
    const out = renderTemplate(t, demoCtx(), 'en');
    expect(out.plainText).toContain('s.8');
    expect(out.plainText).toContain('market rent');
    expect(out.plainText).toContain('vacant since May 2025');
    expect(out.plainText).toContain('PLD 2023 Lahore 711');
    expect(out.plainText).toContain('src-lhc-pld711');
  });

  it('T1 fee schedule matches Phase-0 findings with source + date', () => {
    const t = templates.find((x) => x.id === 'nadra-sc-loa-pack')!;
    const out = renderTemplate(t, demoCtx(), 'en');
    expect(out.plainText).toContain('Rs 20,000');
    expect(out.plainText).toContain('Rs 10,000');
    expect(out.plainText).toContain('src-act2020-nadra · fetched 2026-11-27');
    expect(out.plainText).toContain('s.30');
    expect(out.plainText).toContain('14 days');
  });

  it('T2 particulars (a)–(f) + s.379 + Schedule VIII are present', () => {
    const t = templates.find((x) => x.id === 'succession-petition-372')!;
    const out = renderTemplate(t, demoCtx(), 'en');
    for (const letter of ['(a)', '(b)', '(c)', '(d)', '(e)', '(f)']) expect(out.plainText).toContain(letter);
    expect(out.plainText).toContain('s.379');
    expect(out.plainText).toContain('Schedule VIII');
    expect(out.plainText).toContain('District Judge');
  });

  it('T4 official flow: token+biometrics → challan → Bank of Punjab/PSID → ADLR', () => {
    const t = templates.find((x) => x.id === 'intiqal-virasat-pack')!;
    const out = renderTemplate(t, demoCtx(), 'en');
    expect(out.plainText).toMatch(/Token \+ biometrics/i);
    expect(out.plainText).toContain('challan');
    expect(out.plainText).toContain('Bank of Punjab');
    expect(out.plainText).toContain('PSID');
    expect(out.plainText).toContain('ADLR');
    expect(out.plainText).toContain('witnesses');
    expect(out.plainText).toContain('Khewat / Khatuni / Khasra');
  });
});

describe('drafts i18n + case store', () => {
  it('drafts namespace exists in all three languages with matching keys', () => {
    const keys = (o: object) => JSON.stringify(Object.keys(o).sort());
    expect(keys(DICT.en.drafts)).toBe(keys(DICT.ur.drafts));
    expect(keys(DICT.en.drafts)).toBe(keys(DICT.roman.drafts));
    expect(DICT.ur.drafts.title).toMatch(/[؀-ۿ]/);
    expect(DICT.roman.drafts.title).not.toMatch(/[؀-ۿ]/);
    expect(DICT.en.drafts.cl5).toContain('verify before filing');
  });

  it('case-store roundtrips facts + graph through localStorage', () => {
    const mem = new Map<string, string>();
    (globalThis as Record<string, unknown>).localStorage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k)
    };
    expect(loadCase()).toBeNull();
    saveCase(DEMO_FACTS, DEMO_GRAPH);
    const back = loadCase();
    expect(back?.facts.deceased.name).toBe('Late Muhammad Aslam');
    expect(back?.graph?.heirs).toHaveLength(4);
    clearCase();
    expect(loadCase()).toBeNull();
  });
});
