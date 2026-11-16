import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { history } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

const FILMS = 40;
const RATED = history(Array.from({ length: FILMS }, (_, i) => [`Film ${i}`, i % 2 === 0 ? 5 : 2]));
const SAME_FILMS_NO_RATINGS = history(Array.from({ length: FILMS }, (_, i) => [`Film ${i}`, null]));
const OTHER = history(
  Array.from({ length: FILMS }, (_, i) => [`Film ${i}`, i % 2 === 0 ? 4.5 : 1]),
);

const width = (c: { interval: { low: number; high: number } }) => c.interval.high - c.interval.low;

describe('AC-10 · profile with watched films only', () => {
  it('given a profile with watched films only, when it is compared, then it gives a result', () => {
    const evidence = evidenceFromFilmsInCommon(SAME_FILMS_NO_RATINGS, OTHER);
    // Half of the other person's films are above their mean and half below; each counts a quarter.
    expect(evidence).toEqual({ agreements: 5, disagreements: 5 });
    const c = compatibility(evidence, PROTOTYPE_PRIOR);
    expect(c.estimate).toBeGreaterThan(0);
    expect(c.estimate).toBeLessThan(1);
    expect(width(c)).toBeGreaterThan(0);
  });

  it('given the same profile with and without ratings, when it is compared, then the interval without ratings is wider', () => {
    const withRatings = compatibility(evidenceFromFilmsInCommon(RATED, OTHER), PROTOTYPE_PRIOR);
    const without = compatibility(
      evidenceFromFilmsInCommon(SAME_FILMS_NO_RATINGS, OTHER),
      PROTOTYPE_PRIOR,
    );
    expect(width(without)).toBeGreaterThan(width(withRatings));
  });

  it('given two profiles with watched films only, when they are compared, then the films in common count a little', () => {
    const evidence = evidenceFromFilmsInCommon(SAME_FILMS_NO_RATINGS, SAME_FILMS_NO_RATINGS);
    expect(evidence).toEqual({ agreements: FILMS * 0.25 * 0.25, disagreements: 0 });
  });
});
