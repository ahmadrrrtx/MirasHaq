// Phase-5 calc gate — waterfall arithmetic, MFLO representation, per-heir
// hajb explanations and render entries. Complements engine-vectors.test.ts
// (fraction vectors). faraid-engine-verification skill applies.
import { describe, it, expect } from 'vitest';
import classicJson from '../vectors/classic.json';
import phase5Json from '../vectors/phase5.json';
import { computeShares, heirGender } from '@/engine/faraid';
import { explainShares, explainShare } from '@/engine/explain';
import { computeWaterfall, fmtPkr } from '@/engine/waterfall';
import type { HeirGraph, Heir } from '@/engine/types';

type WaterfallVector = {
  id: string;
  title: string;
  deceasedGender: 'M' | 'F';
  heirs: { rel: string; count: number }[];
  assetsPkr: number;
  estate: {
    funeralPkr?: number;
    debtsPkr?: number;
    wasiyyahPkr?: number;
    wasiyyahConsent?: boolean;
    wasiyyahToHeir?: boolean;
  };
  expectedSteps: Record<string, number>;
  expectedWarnings: string[];
  wasiyyahAppliedPkr: number;
};

const wfVectors = (phase5Json as unknown as { vectors: WaterfallVector[] }).vectors.filter(
  (v) => (v as unknown as { kind: string }).kind === 'waterfall'
);

function wfGraph(v: WaterfallVector): HeirGraph {
  const heirs: Heir[] = v.heirs.map((h) => ({
    id: h.rel,
    rel: h.rel as Heir['rel'],
    gender: heirGender(h.rel as Heir['rel']),
    count: h.count,
    alive: true
  }));
  return {
    marhum: { gender: v.deceasedGender },
    heirs,
    assets: [{ id: 'a1', type: 'bank', label: 'seed', valuePkr: v.assetsPkr }],
    estate: { ...v.estate },
    jurisdiction: 'PUNJAB'
  };
}

describe('pre-faraid waterfall (brief §2)', () => {
  for (const v of wfVectors) {
    it(`${v.id}: ${v.title}`, () => {
      const report = computeShares(wfGraph(v));
      const wf = report.waterfall!;

      const byKey = Object.fromEntries(wf.steps.map((s) => [s.key, s.valuePkr]));
      for (const [key, value] of Object.entries(v.expectedSteps)) {
        expect(byKey[key], `${v.id} step ${key}`).toBe(value);
      }
      expect(byKey.net, `${v.id} net`).toBe(report.estateNetPkr);
      expect(wf.wasiyyah.appliedPkr, `${v.id} applied`).toBe(v.wasiyyahAppliedPkr);
      expect(wf.warnings.map((w) => w.code).sort(), `${v.id} warnings`).toEqual(
        [...v.expectedWarnings].sort()
      );

      // Every step must expose language-neutral arithmetic with its own result.
      for (const step of wf.steps) {
        expect(step.arithmetic.length).toBeGreaterThan(0);
        expect(step.arithmetic, `${v.id} arithmetic ends in value`).toContain(
          fmtPkr(step.valuePkr)
        );
      }
    });
  }

  it('acceptance demo: funeral 50k, debt 200k, wasiyyat attempt 40% of gross → capped with warning', () => {
    const v = wfVectors.find((x) => x.id === 'W1')!;
    const report = computeShares(wfGraph(v));
    const wf = report.waterfall!;
    expect(wf.wasiyyah.requestedPkr).toBe(340000); // 40% of 850,000 attempted
    expect(wf.wasiyyah.capPkr).toBe(200000);
    expect(wf.wasiyyah.appliedPkr).toBe(200000);
    expect(wf.wasiyyah.capped).toBe(true);
    expect(report.estateNetPkr).toBe(400000);
    expect(wf.warnings.map((w) => w.code)).toContain('wasiyyat_capped');
    // exact arithmetic strings the UI shows
    expect(wf.steps[1].arithmetic).toBe('850,000 - 50,000 = 800,000');
    expect(wf.steps[2].arithmetic).toBe('800,000 - 200,000 = 600,000');
    expect(wf.steps[3].arithmetic).toBe(
      '600,000 / 3 = 200,000 (cap) · applied 200,000 · 600,000 - 200,000 = 400,000'
    );
    expect(wf.steps[4].arithmetic).toBe('400,000');
  });

  it('wasiyyat requested above a third of residue is floored, never over-applied', () => {
    const r = computeWaterfall({ estatePkr: 850000, wasiyyahPkr: 400000 });
    expect(r.wasiyyah.capPkr).toBe(Math.floor(850000 / 3));
    expect(r.wasiyyah.appliedPkr).toBe(r.wasiyyah.capPkr);
    expect(r.netDistributablePkr).toBe(850000 - r.wasiyyah.capPkr);
    expect(r.warnings.map((w) => w.code)).toContain('wasiyyat_capped');
  });

  it('heir-beneficiary bequest without consent is flagged and not applied (flag, never auto-apply)', () => {
    const r = computeWaterfall({
      estatePkr: 850000,
      wasiyyahPkr: 100000,
      wasiyyahToHeir: true,
      wasiyyahConsent: false
    });
    expect(r.wasiyyah.appliedPkr).toBe(0);
    expect(r.netDistributablePkr).toBe(850000);
    expect(r.warnings.map((w) => w.code)).toContain('wasiyyat_heir_needs_consent');
  });

  it('estate below funeral floors to zero with an explicit warning', () => {
    const r = computeWaterfall({ estatePkr: 40000, funeralPkr: 50000 });
    expect(r.netDistributablePkr).toBe(0);
    expect(r.warnings.map((w) => w.code)).toContain('funeral_over_estate');
  });
});

describe('MFLO 1961 s.4 toggle (brief §3)', () => {
  const base = (): HeirGraph => ({
    marhum: { gender: 'M' },
    heirs: [
      { id: 'wife', rel: 'wife', gender: 'F', count: 1, alive: true },
      { id: 'mother', rel: 'mother', gender: 'F', count: 1, alive: true },
      { id: 'grandson', rel: 'grandson', gender: 'M', count: 1, alive: true }
    ],
    assets: [{ id: 'a1', type: 'bank', label: 'seed', valuePkr: 720_000 }],
    estate: {},
    jurisdiction: 'PUNJAB'
  });

  it('ON: grandson represents the predeceased son (17/24) with an explicit note', () => {
    const g = base();
    g.mfloS4 = true;
    const r = computeShares(g);
    const entry = r.heirEntries.find((e) => e.heirId === 'grandson')!;
    expect(`${entry.finalShare!.n}/${entry.finalShare!.d}`).toBe('17/24');
    expect(entry.mfloNote).toContain('MFLO 1961 s.4');
    expect(r.shares.find((s) => s.heirId === 'wife')!.fraction).toEqual({ n: 1, d: 8 });
  });

  it('OFF: grandson is blocked with excluded_no_mflo and radd fills the estate', () => {
    const g = base();
    g.mfloS4 = false;
    const r = computeShares(g);
    const grandson = r.shares.find((s) => s.heirId === 'grandson')!;
    expect(grandson.blocked).toBe(true);
    expect(grandson.blockReason).toBe('excluded_no_mflo');
    expect(grandson.fraction).toBeNull();
    expect(r.flags.aulRadd).toContain('radd');
    // spouse/parent shares differ between the two modes — the toggle changes the outcome
    expect(r.shares.find((s) => s.heirId === 'wife')!.fraction).toEqual({ n: 1, d: 4 });
  });

  it('default is ON (law of Pakistan)', () => {
    const r = computeShares(base()); // no mfloS4 key
    expect(r.shares.find((s) => s.heirId === 'grandson')!.blocked).toBeFalsy();
  });
});

describe('hajb explanations + excluded list (brief §4)', () => {
  function g(heirs: [string, number][], extra?: Partial<HeirGraph>): HeirGraph {
    const female = new Set(['wife', 'daughter', 'mother', 'full_sister', 'paternal_sister', 'maternal_sister', 'granddaughter']);
    return {
      marhum: { gender: 'F' },
      heirs: heirs.map(([rel, count]) => ({
        id: rel,
        rel: rel as Heir['rel'],
        gender: (female.has(rel) ? 'F' : 'M') as 'M' | 'F',
        count,
        alive: true
      })),
      assets: [{ id: 'a1', type: 'bank', label: 'seed', valuePkr: 720_000 }],
      estate: {},
      jurisdiction: 'PUNJAB',
      ...extra
    };
  }

  it('blocked heirs carry a hajb code + citation, never silent', () => {
    // Akdariyya: full sister excluded by the grandfather
    const graph = g([
      ['husband', 1],
      ['mother', 1],
      ['grandfather', 1],
      ['full_sister', 1]
    ]);
    const r = computeShares(graph);
    const sister = r.shares.find((s) => s.heirId === 'full_sister')!;
    expect(sister.blocked).toBe(true);
    const exp = explainShare(graph, sister, r);
    expect(exp.code).toBe('hajb_grandfather');
    expect(exp.citation).toBeTruthy();
    expect(exp.blocked).toBe(true);
  });

  it('MFLO-OFF block is labelled excluded_no_mflo with the statute citation', () => {
    const graph = g([['wife', 1], ['grandson', 1]], { mfloS4: false });
    const r = computeShares(graph);
    const exp = explainShares(graph, r).find((e) => e.heirId === 'grandson')!;
    expect(exp.code).toBe('hajb_mflo_off');
    expect(exp.citation).toContain('Muslim Family Laws Ordinance 1961, s.4');
  });

  it('spouse explanations follow actual child presence, not graph noise', () => {
    const withChild = g([['wife', 1], ['son', 1]]);
    const r1 = computeShares(withChild);
    expect(explainShare(withChild, r1.shares[0], r1).code).toBe('wife_child');

    const noChild = g([['wife', 1], ['full_brother', 1]]);
    const r2 = computeShares(noChild);
    expect(explainShare(noChild, r2.shares[0], r2).code).toBe('wife_no_child');
  });

  it('every blocked share has an explanation entry with a citation', () => {
    const graph = g([['wife', 1], ['mother', 1], ['grandson', 1]], { mfloS4: false });
    const r = computeShares(graph);
    const blocked = r.shares.filter((s) => s.blocked);
    expect(blocked.length).toBeGreaterThan(0);
    const exps = explainShares(graph, r);
    for (const b of blocked) {
      const e = exps.find((x) => x.heirId === b.heirId)!;
      expect(e.blocked, b.heirId).toBe(true);
      expect(e.citation, b.heirId).toBeTruthy();
    }
  });
});

describe('render entries (heirEntries) — Share Sheet source', () => {
  function g(): HeirGraph {
    return {
      marhum: { gender: 'M' },
      heirs: [
        { id: 'wife', rel: 'wife', gender: 'F', count: 1, alive: true },
        { id: 'mother', rel: 'mother', gender: 'F', count: 1, alive: true },
        { id: 'grandson', rel: 'grandson', gender: 'M', count: 1, alive: true },
        { id: 'granddaughter', rel: 'granddaughter', gender: 'F', count: 2, alive: true }
      ],
      assets: [{ id: 'a1', type: 'bank', label: 'seed', valuePkr: 720_000 }],
      estate: {},
      jurisdiction: 'PUNJAB',
      mfloS4: true
    };
  }

  it('pool entries sum exactly to the represented pot (2:1:1 among grandchildren)', () => {
    const r = computeShares(g());
    const grandson = r.heirEntries.find((e) => e.heirId === 'grandson')!;
    const gd = r.heirEntries.find((e) => e.heirId === 'granddaughter')!;
    // collective family share: grandson 17/48, each gd 17/96 → family total for the gd line = 17/48
    expect(`${grandson.finalShare!.n}/${grandson.finalShare!.d}`).toBe('17/48');
    expect(`${gd.finalShare!.n}/${gd.finalShare!.d}`).toBe('17/96');
    // pool semantics: the gd LINE takes 17/48 of the estate in total
    expect(`${gd.poolShare!.n}/${gd.poolShare!.d}`).toBe('17/48');
    const pot = 17 / 48;
    expect(grandson.familyTotalPkr).toBe(Math.round(pot * 720000));
    expect(gd.familyTotalPkr).toBe(Math.round(pot * 720000));
    expect(grandson.familyTotalPkr + gd.familyTotalPkr).toBe(
      Math.round((17 / 24) * 720000)
    );
  });

  it('entry totals reconcile with the distributable estate', () => {
    const r = computeShares(g());
    const sumEntries = r.heirEntries.reduce((acc, e) => acc + e.familyTotalPkr, 0);
    expect(Math.abs(sumEntries - r.estateNetPkr!)).toBeLessThanOrEqual(2);
  });
});

describe('vector accounting (brief §5 — suite count for the sitewide label)', () => {
  it('the suite is 67 vectors (36 classic + 31 phase-5)', () => {
    expect(classicJson.vectors.length + phase5Json.vectors.length).toBe(67);
  });
});
