// Fraction utilities — shared by all engine modules (pure, no I/O)
import type { Fraction } from './types';

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number): number => Math.abs(a * b) / gcd(a, b);

export const frac = (n: number, d: number = 1): Fraction => {
  if (d === 0) throw new Error('fraction denominator 0');
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};

export const addFrac = (a: Fraction, b: Fraction): Fraction =>
  frac(a.n * b.d + b.n * a.d, a.d * b.d);

export const subFrac = (a: Fraction, b: Fraction): Fraction =>
  frac(a.n * b.d - b.n * a.d, a.d * b.d);

export const mulFrac = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.n, a.d * b.d);

/** Sum a list of fractions; used by tests as the invariant gate. */
export const sumFracs = (list: Fraction[]): Fraction =>
  list.reduce<Fraction>((acc, f) => addFrac(acc, f), frac(0));

export const isOne = (f: Fraction): boolean => f.n === f.d;
