// Engine vector gate — runs seed vectors THROUGH the real engine (computeShares).
// faraid-engine-verification skill: this suite must stay green on every engine change.
import { describe, it, expect } from 'vitest';
import vectorsJson from '../vectors/classic.json';
import phase5Json from '../vectors/phase5.json';
import { computeShares, heirGender } from '@/engine/faraid';
import type { HeirGraph, Heir } from '@/engine/types';

type Vector = {
  id: string;
  kind: string;
  title?: string;
  deceasedGender: 'M' | 'F';
  heirs: { rel: string; count: number }[];
  expected: { rel: string; n: number; d: number }[];
  blocked?: { rel: string; reason: string }[];
  preRadd?: { rel: string; n: number; d: number }[];
  mfloS4?: boolean;
};

const classic = vectorsJson as unknown as { vectors: Vector[] };
const phase5 = phase5Json as unknown as { vectors: Vector[] };

// Fraction-kinds from both files (waterfall vectors are asserted in phase5-calc.test.ts)
const suite = {
  vectors: [
    ...classic.vectors,
    ...phase5.vectors.filter((v) => v.kind !== 'waterfall')
  ]
};
export const TOTAL_VECTOR_COUNT = classic.vectors.length + phase5.vectors.length;

function toGraph(v: Vector): HeirGraph {
  const heirs: Heir[] = v.heirs.map((h) => ({
    id: h.rel, // id === rel simplifies assertions
    rel: h.rel as Heir['rel'],
    gender: heirGender(h.rel as Heir['rel']),
    count: h.count,
    alive: true
  }));
  return {
    marhum: { gender: v.deceasedGender },
    heirs,
    assets: [{ id: 'a1', type: 'bank', label: 'seed', valuePkr: 720_000 }],
    estate: {},
    jurisdiction: 'PUNJAB',
    ...(v.mfloS4 !== undefined ? { mfloS4: v.mfloS4 } : {})
  };
}

describe(`engine × seed vectors (${classic.vectors.length} classic + ${phase5.vectors.filter((v) => v.kind !== 'waterfall').length} phase-5 fraction)`, () => {
  for (const v of suite.vectors) {
    it(`${v.id}: ${v.id === 'V2' ? 'hijab blocks full brother' : v.id === 'V3' ? 'radd gives residue to sole husband' : 'classic split matches law-paper fractions'}`, () => {
      const report = computeShares(toGraph(v));
      expect(report.engineVersion).toContain('islamic-utils');
      expect(report.disclaimerId).toBeTruthy();

      for (const exp of v.expected) {
        const share = report.shares.find((s) => s.heirId === exp.rel);
        expect(share, `${v.id}: share for ${exp.rel}`).toBeDefined();
        expect(share!.blocked, `${v.id}: ${exp.rel} must not be blocked`).toBeFalsy();
        expect(
          `${share!.fraction!.n}/${share!.fraction!.d}`,
          `${v.id}: ${exp.rel}`
        ).toBe(`${exp.n}/${exp.d}`);
      }

      for (const b of v.blocked ?? []) {
        const share = report.shares.find((s) => s.heirId === b.rel);
        if (share) {
          expect(share.blocked, `${v.id}: ${b.rel} blocked`).toBe(true);
          expect(share.fraction).toBeNull();
        }
        // absent-from-list is also acceptable upstream behavior for blocked heirs
      }

      // Every vector — including radd/aul/gharrawain — must award fractions summing to exactly 1
      const sum = report.shares
        .filter((s) => !s.blocked && s.fraction)
        .reduce((acc, s) => {
          const { n, d } = s.fraction!;
          return { n: acc.n * d + n * acc.d, d: acc.d * d };
        }, { n: 0, d: 1 });
      expect(sum.n / sum.d, `${v.id} awarded sum`).toBeCloseTo(1, 10);
    });
  }

  it('rejects wife+husband graph (GRAPH_INVALID)', () => {
    const g = toGraph(suite.vectors[0]);
    g.heirs.push({ id: 'husband', rel: 'husband', gender: 'M', count: 1, alive: true });
    expect(() => computeShares(g)).toThrowError(/mutually exclusive/);
  });
});
