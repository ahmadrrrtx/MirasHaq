// Vector-suite invariant gate (scaffold): every non-blocked expected set must sum to 1.
// Phase 1 replaces/extends this with direct computeShares() assertions once the port lands.
import { describe, it, expect } from 'vitest';
import vectors from '../vectors/classic.json';
import { frac, sumFracs, isOne } from '@/engine/fraction';

type V = {
  id: string;
  kind: string;
  expected: { rel: string; n: number; d: number }[];
  blocked?: unknown[];
  provenance: string;
};

const suite = vectors as unknown as { vectors: V[] };

describe('classic vector suite (seed)', () => {
  it('ships the seed vectors with provenance', () => {
    expect(suite.vectors.length).toBeGreaterThanOrEqual(3);
    for (const v of suite.vectors) {
      expect(v.provenance, `${v.id} provenance`).toMatch(/hand_verified|upstream_vector|oracle_only/);
    }
  });

  for (const v of suite.vectors) {
    it(`${v.id} — awarded fractions sum to exactly 1`, () => {
      const sum = sumFracs(v.expected.map((e) => frac(e.n, e.d)));
      expect(isOne(sum), `${v.id} sums to ${sum.n}/${sum.d}`).toBe(true);
    });
  }

  it('V2 blocks the full brother (father present)', () => {
    const v2 = suite.vectors.find((x) => x.id === 'V2')!;
    expect(v2.blocked).toHaveLength(1);
  });
});
