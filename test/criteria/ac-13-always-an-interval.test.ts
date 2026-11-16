import { describe, expect, it } from 'vitest';
import { betaQuantile } from '#domain/beta.ts';
import {
  type Compatibility,
  compatibility,
  evidenceFromFilmsInCommon,
} from '#domain/compatibility.ts';
import { history } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

const A = history([
  ['F1', 5],
  ['F2', 4],
  ['F3', 2],
  ['F4', 1],
  ['Only A', 3],
]);
const B = history([
  ['F1', 4.5],
  ['F2', 1],
  ['F3', 2],
  ['F4', 5],
  ['Only B', 3],
]);

/** Finds x with cdf(x) = p by bisection, to check the quantiles against a known formula. */
function invert(cdf: (x: number) => number, p: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

describe('AC-13 · always with an interval', () => {
  it('given any two profiles, when compatibility is computed, then a percentage with a 90 % interval comes out', () => {
    const c = compatibility(evidenceFromFilmsInCommon(A, B), PROTOTYPE_PRIOR);
    expect(c.estimate).toBeGreaterThan(0);
    expect(c.estimate).toBeLessThan(1);
    expect(c.interval.low).toBeLessThan(c.estimate);
    expect(c.interval.high).toBeGreaterThan(c.estimate);
    expect(c.interval.level).toBe(0.9);
  });

  it('given the evidence of a pair, when compatibility is computed, then the estimate is the mean and the interval runs from the 5th to the 95th percentile of its Beta', () => {
    // 2 agreements (F1, F3) and 2 disagreements (F2, F4) on a prior worth 32 films at 58.5%.
    const evidence = evidenceFromFilmsInCommon(A, B);
    expect(evidence).toEqual({ agreements: 2, disagreements: 2 });
    const a = 32 * 0.585 + 2;
    const b = 32 * 0.415 + 2;
    const c = compatibility(evidence, PROTOTYPE_PRIOR);
    expect(c.estimate).toBeCloseTo(a / (a + b), 10);
    expect(c.interval.low).toBeCloseTo(betaQuantile(a, b, 0.05), 10);
    expect(c.interval.high).toBeCloseTo(betaQuantile(a, b, 0.95), 10);
  });

  it('given a Beta whose quantiles have a formula, when they are computed, then they match it', () => {
    // Beta(1, 1) is uniform: its quantile p is p.
    expect(betaQuantile(1, 1, 0.05)).toBeCloseTo(0.05, 3);
    expect(betaQuantile(1, 1, 0.95)).toBeCloseTo(0.95, 3);
    // Beta(a, 1) has cdf x^a: its quantile p is p^(1/a).
    expect(betaQuantile(5, 1, 0.05)).toBeCloseTo(0.05 ** (1 / 5), 3);
    expect(betaQuantile(5, 1, 0.95)).toBeCloseTo(0.95 ** (1 / 5), 3);
    // Beta(2, 2) has cdf 3x² − 2x³.
    const cdf22 = (x: number) => 3 * x ** 2 - 2 * x ** 3;
    expect(betaQuantile(2, 2, 0.05)).toBeCloseTo(invert(cdf22, 0.05), 3);
    expect(betaQuantile(2, 2, 0.95)).toBeCloseTo(invert(cdf22, 0.95), 3);
    // Beta(1, b) has cdf 1 − (1 − x)^b, also when it is very narrow.
    expect(betaQuantile(1, 400, 0.95)).toBeCloseTo(1 - 0.05 ** (1 / 400), 3);
    expect(betaQuantile(3000, 1, 0.05)).toBeCloseTo(0.05 ** (1 / 3000), 3);
  });

  it('given the Compatibility type, when it is built without an interval, then it does not compile', () => {
    // The type check that runs with the linter fails if this line ever compiles.
    // @ts-expect-error a compatibility needs its interval
    const bare: Compatibility = { estimate: 0.8 };
    expect(bare).toBeDefined();
  });

  it('given two profiles with no films in common, when compatibility is computed, then it is the prior, with its interval', () => {
    const c = compatibility(evidenceFromFilmsInCommon(A, history([['Other', 4]])), PROTOTYPE_PRIOR);
    expect(c.estimate).toBeCloseTo(0.585, 10);
    expect(c.interval.high - c.interval.low).toBeGreaterThan(0.2);
  });

  it('given a person who rates everything the same, when compatibility is computed, then their films are no evidence', () => {
    const flat = history([
      ['F1', 4],
      ['F2', 4],
      ['F3', 4],
    ]);
    expect(evidenceFromFilmsInCommon(A, flat)).toEqual({ agreements: 0, disagreements: 0 });
  });

  it('given a film one of the two only watched, when the evidence is added up, then it counts a quarter', () => {
    const partly = history([
      ['F1', null],
      ['F2', 5],
      ['F3', 1],
    ]);
    // F1 is above the mean for A and a weak positive for the other: an agreement worth 0.25.
    expect(evidenceFromFilmsInCommon(A, partly)).toEqual({ agreements: 2.25, disagreements: 0 });
  });
});
