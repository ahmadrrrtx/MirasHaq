// Demo seed must always produce a valid, citing report (design-spec demo script).
import { describe, it, expect } from 'vitest';
import { computeShares } from '@/engine/faraid';
import { DEMO_GRAPH, DEMO_LABEL } from '@/lib/demo';

describe('demo seed (Ch. Rafiq, fictional)', () => {
  const report = computeShares(DEMO_GRAPH);

  it('computes without error and stamps engine + disclaimer', () => {
    expect(report.engineVersion).toContain('islamic-utils');
    expect(report.disclaimerId).toBe('mirashaq-disclaimer-v1');
  });

  it('wife gets fard 1/8, parents 1/6 each', () => {
    const byId = new Map(report.shares.map((s) => [s.heirId, s.fraction]));
    expect(`${byId.get('wife')!.n}/${byId.get('wife')!.d}`).toBe('1/8');
    expect(`${byId.get('mother')!.n}/${byId.get('mother')!.d}`).toBe('1/6');
    expect(`${byId.get('father')!.n}/${byId.get('father')!.d}`).toBe('1/6');
  });

  it('children take the residue (sum = 1) with nobody blocked', () => {
    expect(report.shares.some((s) => s.blocked)).toBe(false);
    const sum = report.shares.reduce(
      (acc, s) => ({ n: acc.n * s.fraction!.d + s.fraction!.n * acc.d, d: acc.d * s.fraction!.d }),
      { n: 0, d: 1 }
    );
    expect(sum.n / sum.d).toBeCloseTo(1, 10);
    const sons = report.shares.find((s) => s.heirId === 'son')!;
    expect(sons.asaba).toBe(true);
  });

  it('is labelled fictional', () => {
    expect(DEMO_LABEL).toContain('fictional');
  });
});
