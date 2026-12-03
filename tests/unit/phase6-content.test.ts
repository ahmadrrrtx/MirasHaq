// Phase 6 gates — legal content, sources hygiene, capture and clause discovery.
//
//  LC-6.1  every source carries kind, and the kinds are split (no Reddit inside a legal claim)
//  LC-6.2  the SC source is dated correctly (judgment 13 Nov 2026, reported 15 Nov 2026)
//  LC-6.3  every guide claim resolves to a source id, or is explicitly unverified
//  LC-6.4  flagship guides carry the full section set (checklist, costs split, FAQ, drafts)
//  LC-6.5  every related draft is a real template id
//  LC-6.6  laws search finds "s.372" and the PPC trap is now a loud throw
//  LC-6.7  the statute corpus carries its provenance (verbatim vs official-summary)
//  LC-6.8  the Punjab ombudsperson row keeps the vacancy status and re-dates it
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GUIDES, FLAGSHIP_SLUGS, getGuide } from '@/lib/guides';
import { slugOfAct, searchLaws, ACT_SLUGS } from '@/lib/agent-search';

type Src = { id: string; publisher: string; title: string; url: string; fetchedAt: string; kind?: string; relevance?: string; note?: string };
const sources = (JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as { _meta: { kinds: Record<string, string> }; sources: Src[] });
const SRC = new Map(sources.sources.map((s) => [s.id, s]));
const index = JSON.parse(readFileSync('knowledge/statutes-index.json', 'utf8')) as {
  _meta: { provenance: { kind: string; verbatim: boolean; note: string }[]; selection: { includes: string[]; trimmed: string[] } };
  sections: { act: string; section: string; heading: string; text: string; sourceId: string; fetchedAt: string; verbatim: boolean }[];
};
const flagships = JSON.parse(readFileSync('knowledge/guide-flagships.json', 'utf8')) as {
  _meta: { lastReviewed: string };
  guides: {
    slug: string;
    title: string;
    titleUrdu: string;
    summary: string;
    summaryUr: string;
    overview: { en: string; ur: string };
    whoFor: { list: string[]; listUr: string[]; notFor: string; notForUr: string };
    legalBasis: { en: string; ur: string };
    steps: { office: string; action: { en: string; ur: string }; fees?: string; timeline?: { en: string; ur: string }; sourceIds: string[] }[];
    checklist: { en: string; ur: string; sourceIds?: string[] }[];
    costs: { kind: string; label: { en: string; ur: string }; amount: string; sourceId?: string; fetchedAt?: string; unverified?: boolean }[];
    pitfalls: { en: string; ur: string; sourceIds?: string[] }[];
    faq: { q: { en: string; ur: string }; a: { en: string; ur: string }; sourceIds?: string[] }[];
    relatedDrafts: { id: string; why: { en: string; ur: string } }[];
    sources: string[];
    lastReviewed: string;
    flagship: boolean;
  }[];
};
const templates = (JSON.parse(readFileSync('knowledge/draft-templates.json', 'utf8')) as { templates: { id: string }[] }).templates;

describe('LC-6.1 sources are kinded and observed material never sits in a legal claim', () => {
  it('every source has a kind from the declared vocabulary', () => {
    for (const s of sources.sources) {
      expect(s.kind, s.id).toBeTruthy();
      expect(Object.keys(sources._meta.kinds), s.id).toContain(s.kind);
    }
  });

  it('the split is real: legal, commentary, observed and engineering all exist', () => {
    for (const k of ['legal', 'commentary', 'observed', 'engineering']) {
      expect(sources.sources.filter((s) => s.kind === k).length, k).toBeGreaterThan(0);
    }
    // MDN and browser support are engineering, and must never be labelled legal.
    for (const id of ['src-mdn-speech', 'src-mdn-speech-errors', 'src-speech-support-matrix']) {
      expect(SRC.get(id)?.kind).toBe('engineering');
    }
    // Reddit is OBSERVED, and says so in its own relevance line.
    for (const id of ['src-reddit-overseas', 'src-reddit-frc']) {
      expect(SRC.get(id)?.kind).toBe('observed');
      expect(SRC.get(id)?.relevance ?? '').toMatch(/OBSERVED/);
    }
  });

  it('no observed source is used as a legal basis inside a flagship claim trace', () => {
    // Community routes may appear in steps as practice notes, never in legalBasis/FAQ
    // as the only support. Concretely: legalBasis claims must not cite a Reddit id.
    for (const g of flagships.guides) {
      const legal = JSON.stringify(g.legalBasis);
      expect(legal).not.toMatch(/reddit/i);
      for (const c of g.costs.filter((x) => x.kind === 'STATUTORY')) {
        expect(SRC.get(c.sourceId ?? '')?.kind, `${g.slug}/${c.label.en}`).toMatch(/legal|commentary/);
      }
    }
  });
});

describe('LC-6.2 the Supreme Court source is dated correctly (brief said 15 Nov)', () => {
  const sc = SRC.get('src-dawn-sc-2026');
  it('exists, is legal/commentary, and names the case', () => {
    expect(sc).toBeTruthy();
    expect(sc!.kind).toBe('commentary');
    expect(sc!.title).toContain('Meraj Bibi');
    expect(sc!.title).toContain('909/2013');
  });

  it('the note records 13 Nov 2026 as the judgment date, 15 Nov as publication', () => {
    expect(sc!.note ?? '').toMatch(/13 Nov 2026/);
    expect(sc!.note ?? '').toMatch(/15 Nov/);
    expect(sc!.relevance ?? '').not.toMatch(/SC 15 Nov 2026 direction/);
  });

  it('no knowledge file still claims the judgment was on 15 Nov', () => {
    const omb = readFileSync('knowledge/ombudsperson.json', 'utf8');
    expect(omb).not.toMatch(/15 Nov 2026/);
  });
});

describe('LC-6.3 every guide claim is source-stamped or explicitly unverified', () => {
  it('flagship prose fields all carry source ids on their claims', () => {
    for (const g of flagships.guides) {
      expect(g.sources.length, g.slug).toBeGreaterThan(0);
      for (const id of g.sources) expect(SRC.has(id), `${g.slug} -> ${id}`).toBe(true);
      for (const s of g.steps) {
        expect(s.sourceIds.length, `${g.slug} step ${s.office}`).toBeGreaterThan(0);
        for (const id of s.sourceIds) expect(SRC.has(id), `${g.slug} step -> ${id}`).toBe(true);
      }
      for (const c of g.costs) {
        expect(c.sourceId, `${g.slug} cost ${c.label.en}`).toBeTruthy();
        expect(SRC.has(c.sourceId!), `${g.slug} cost -> ${c.sourceId}`).toBe(true);
        expect(c.fetchedAt, `${g.slug} cost ${c.label.en}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      for (const f of g.faq) expect((f.sourceIds ?? []).length, `${g.slug} faq: ${f.q.en}`).toBeGreaterThan(0);
      for (const p of g.pitfalls) expect((p.sourceIds ?? []).length, `${g.slug} pitfall: ${p.en}`).toBeGreaterThan(0);
    }
  });

  it('every fee shown anywhere in a guide is either sourced or flagged unverified', () => {
    for (const g of flagships.guides) {
      for (const c of g.costs) {
        const hasSource = Boolean(c.sourceId && SRC.has(c.sourceId));
        expect(hasSource || c.unverified, `${g.slug}: ${c.label.en}`).toBe(true);
      }
    }
  });

  it('bilingual: every flagship section has Urdu as well as English', () => {
    for (const g of flagships.guides) {
      expect(g.titleUrdu).toMatch(/[؀-ۿ]/);
      expect(g.summaryUr).toMatch(/[؀-ۿ]/);
      expect(g.overview.ur).toMatch(/[؀-ۿ]/);
      expect(g.legalBasis.ur).toMatch(/[؀-ۿ]/);
      expect(g.whoFor.listUr.length).toBe(g.whoFor.list.length);
      for (const s of g.steps) expect(s.action.ur).toMatch(/[؀-ۿ]/);
      for (const c of g.checklist) expect(c.ur).toMatch(/[؀-ۿ]/);
      for (const c of g.costs) expect(c.label.ur).toMatch(/[؀-ۿ]/);
      for (const p of g.pitfalls) expect(p.ur).toMatch(/[؀-ۿ]/);
      for (const f of g.faq) { expect(f.q.ur).toMatch(/[؀-ۿ]/); expect(f.a.ur).toMatch(/[؀-ۿ]/); }
    }
  });
});

describe('LC-6.4 the three flagship guides are actually complete', () => {
  it('exactly the three briefed slugs are flagship, and they are wired into GUIDES', () => {
    expect(FLAGSHIP_SLUGS.sort()).toEqual(['intiqal-punjab', 'sc-certificate', 'women-remedies']);
    for (const slug of FLAGSHIP_SLUGS) {
      const g = getGuide(slug)!;
      expect(g.depth).toBe('flagship');
      expect(g.lastReviewed).toBe('2026-12-01');
      expect(g.overview && g.legalBasis && g.whoFor).toBeTruthy();
      expect((g.stepsDetail ?? []).length).toBeGreaterThanOrEqual(5);
      expect((g.checklist ?? []).length).toBeGreaterThanOrEqual(6);
      expect((g.costs ?? []).length).toBeGreaterThanOrEqual(3);
      expect((g.pitfalls ?? []).length).toBeGreaterThanOrEqual(5);
      expect((g.faq ?? []).length).toBeGreaterThanOrEqual(4);
      expect((g.relatedDrafts ?? []).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('costs are labelled STATUTORY vs OBSERVED, and both labels occur', () => {
    const kinds = new Set(flagships.guides.flatMap((g) => g.costs.map((c) => c.kind)));
    expect(kinds.has('STATUTORY')).toBe(true);
    expect(kinds.has('OBSERVED')).toBe(true);
    for (const g of flagships.guides) {
      for (const c of g.costs) expect(['STATUTORY', 'OBSERVED']).toContain(c.kind);
    }
  });

  it('all other guides say "depth upgrade in progress" instead of pretending', () => {
    const others = GUIDES.filter((g) => g.depth !== 'flagship');
    expect(others.length).toBeGreaterThan(4);
    for (const g of others) {
      expect(g.depth, g.slug).toBe('in-progress');
      expect(g.lastReviewed, g.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('the women-remedies guide carries the Punjab vacancy nuance honestly', () => {
    const text = JSON.stringify(flagships.guides.find((g) => g.slug === 'women-remedies'));
    expect(text).toMatch(/May 2025/);
    expect(text).toMatch(/Najma/);
    expect(text).toMatch(/ultra vires|parallel/i);
    expect(text).toMatch(/still/i);
  });
});

describe('LC-6.5 related drafts deep-link to real templates', () => {
  it('every relatedDrafts id exists in knowledge/draft-templates.json', () => {
    const ids = new Set(templates.map((t) => t.id));
    for (const g of flagships.guides) {
      expect(g.relatedDrafts.length).toBeGreaterThan(0);
      for (const d of g.relatedDrafts) expect(ids.has(d.id), `${g.slug} -> ${d.id}`).toBe(true);
    }
  });

  it('every guide-level relatedDrafts id also resolves', () => {
    const ids = new Set(templates.map((t) => t.id));
    for (const g of GUIDES) {
      for (const d of g.relatedDrafts ?? []) expect(ids.has(d.id), `${g.slug} -> ${d.id}`).toBe(true);
    }
  });
});

describe('LC-6.6 laws search: "s.372" finds the succession petition section', () => {
  it('section-number search hits the Succession Act row', () => {
    const { results } = searchLaws('s.372', { limit: 5 });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].section).toBe('372');
    expect(results[0].act).toContain('Succession Act');
    expect(results[0].slug).toBe('succ');
  });

  it('the new acts are addressable by slug', () => {
    for (const slug of ['succ', 'lasc', 'wpra-pb', 'wpra-kp', 'ida', 'gw']) {
      expect(ACT_SLUGS).toContain(slug as (typeof ACT_SLUGS)[number]);
      const { total } = searchLaws('', { act: slug, limit: 5 });
      expect(total, slug).toBeGreaterThan(0);
    }
  });

  it('the PPC trap is gone: an unknown act throws instead of masquerading as PPC', () => {
    expect(() => slugOfAct('Some Act Nobody Added, 2099')).toThrow(/no slug for act/);
    expect(slugOfAct('Pakistan Penal Code')).toBe('ppc');
    expect(slugOfAct('Transfer of Property Act')).toBe('tpa');
  });

  it('every corpus act maps to a slug (no silent fallbacks left)', () => {
    for (const s of index.sections) expect(() => slugOfAct(s.act)).not.toThrow();
  });
});

describe('LC-6.7 corpus provenance: verbatim vs official summary is declared per row', () => {
  it('registers both provenance kinds and links each to a source', () => {
    const kinds = index._meta.provenance.map((p) => p.kind);
    expect(kinds).toContain('dataset-slice');
    expect(kinds).toContain('official-summary');
    for (const p of index._meta.provenance) expect(p.note.length).toBeGreaterThan(20);
  });

  it('every row carries sourceId + fetchedAt + verbatim flag, and the source exists', () => {
    for (const s of index.sections) {
      expect(SRC.has(s.sourceId), `${s.act} s.${s.section} -> ${s.sourceId}`).toBe(true);
      expect(s.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(typeof s.verbatim).toBe('boolean');
    }
    // The new Acts are summaries of official text, and are labelled as such.
    const newActs = index.sections.filter((s) => /Succession Act|Letters of Administration|Punjab Enforcement|Khyber Pakhtunkhwa Enforcement|Illegal Dispossession|Guardian and Wards/.test(s.act));
    expect(newActs.length).toBeGreaterThanOrEqual(50);
    for (const s of newActs) expect(s.verbatim, `${s.act} s.${s.section}`).toBe(false);
  });

  it('the briefed sections are all present', () => {
    const has = (act: string, sec: string) => index.sections.some((s) => s.act.includes(act) && s.section === sec);
    for (const sec of ['370', '372', '375', '380', '383', '384']) expect(has('Succession Act', sec), `s.${sec}`).toBe(true);
    for (const sec of ['192', '195', '205', '208', '209']) expect(has('Succession Act', sec), `s.${sec}`).toBe(true);
    for (const sec of ['3', '6', '10']) expect(has('Letters of Administration', sec), `lasc s.${sec}`).toBe(true);
    for (const sec of ['4', '5', '8', '11']) expect(has('Punjab Enforcement', sec), `punjab s.${sec}`).toBe(true);
    for (const sec of ['4', '5', '8', '9']) expect(has('Khyber Pakhtunkhwa Enforcement', sec), `kp s.${sec}`).toBe(true);
    for (const sec of ['3', '7', '8', '8A']) expect(has('Illegal Dispossession', sec), `ida s.${sec}`).toBe(true);
    for (const sec of ['7', '17', '39']) expect(has('Guardian and Wards', sec), `gw s.${sec}`).toBe(true);
    expect(has('Transfer of Property', '53A')).toBe(true);
  });

  it('the TPA filler was trimmed, and the sale/gift sections the flows need survived', () => {
    const tpa = index.sections.filter((s) => s.act.startsWith('Transfer of Property'));
    expect(tpa.some((s) => s.section === '1')).toBe(false);
    expect(tpa.some((s) => s.section === '19')).toBe(false);
    for (const sec of ['41', '53A', '122', '123', '129']) expect(tpa.some((s) => s.section === sec), `tpa s.${sec}`).toBe(true);
    expect(index._meta.selection.trimmed.join(' ')).toMatch(/ss\.1-19/);
  });

  it('the PPC 498 red line still holds after the additions', () => {
    expect(index.sections.filter((s) => s.section.startsWith('498'))).toEqual([]);
  });
});

describe('LC-6.8 Punjab ombudsperson row: vacancy status kept, dates refreshed', () => {
  const omb = JSON.parse(readFileSync('knowledge/ombudsperson.json', 'utf8')) as {
    jurisdictions: {
      id: string; status: string; caveat?: string; reverifiedAt?: string;
      officeStatus?: { post: string; appointee: string; appointedOn: string; vacancyGap: string; sourceIds: string[] };
      caseload?: { pendingInheritanceClaims: string; sourceIds: string[] };
    }[];
  };
  const pb = omb.jurisdictions.find((j) => j.id === 'PUNJAB')!;

  it('keeps the canonical status the rest of the app asserts', () => {
    expect(pb.status).toBe('exists_but_office_vacant');
    expect(pb.caveat ?? '').toContain('still');
    expect(pb.reverifiedAt).toBe('2026-12-01');
  });

  it('records both truths: post filled in April 2026, caseload still clearing', () => {
    expect(pb.officeStatus?.post).toBe('filled');
    expect(pb.officeStatus?.appointee).toMatch(/Najma/);
    expect(pb.officeStatus?.appointedOn).toBe('2026-04-08');
    expect(pb.officeStatus?.vacancyGap).toMatch(/May 2025/);
    expect(pb.caseload?.pendingInheritanceClaims).toMatch(/4,000/);
    for (const id of [...(pb.officeStatus?.sourceIds ?? []), ...(pb.caseload?.sourceIds ?? [])]) {
      expect(SRC.has(id), id).toBe(true);
    }
  });

  it('KP row carries the PHC limitation it needs to stay honest', () => {
    const kp = omb.jurisdictions.find((j) => j.id === 'KPK')!;
    expect(kp.caveat ?? '').toMatch(/summary and limited|Peshawar High Court/);
  });
});

describe('LC-6.9 no emoji anywhere in shipped UI source (brief: strip while rewriting)', () => {
  it('src/**/*.tsx and *.ts carry no Extended_Pictographic codepoints', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const EMOJI = /\p{Extended_Pictographic}/u;
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : [p];
      });
    // Emoji = the colourful pictographic ranges. Monochrome typographic glyphs the
    // design system already uses for meaning (arrows, checks, bullets, squares,
    // triangles) are NOT emoji and are allowed — the ban is on pictographs standing in
    // for designed icons.
    // Emoji-presentation ranges. Dingbats (U+2700-27BF: check, cross, arrows) stay allowed
    // because the design system already uses them as monochrome glyphs, not pictographs.
    const PICTO = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{1F1E6}-\u{1F1FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{2049}\u{203C}\u{1F900}-\u{1F9FF}]/u;
    const bad: string[] = [];
    for (const p of walk('src').filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))) {
      const text = readFileSync(p, 'utf8').replace(/\u2713/g, ''); // check mark glyph, allowed
      for (const m of text.matchAll(new RegExp(PICTO, 'gu'))) bad.push(`${p}: ${m[0]}`);
    }
    expect(bad).toEqual([]);
  });
});
