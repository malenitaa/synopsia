import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { history, IMDB } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

const FILMS = 40;
const ratings = (high: number, low: number) =>
  Array.from({ length: FILMS }, (_, i): [string, number] => [
    `Film ${i}`,
    i % 2 === 0 ? high : low,
  ]);

describe('AC-08 · own scale', () => {
  it('given one person who rates between 2 and 3 and another between 4 and 5 with the same order, when they are compared, then compatibility is high', () => {
    const low = history(ratings(3, 2));
    const high = history(ratings(5, 4));
    // In stars they never give the same rating: every film is at least one star apart.
    expect(low.watched.every((w, i) => (high.watched[i]?.rating ?? 0) - (w.rating ?? 0) >= 1)).toBe(
      true,
    );

    const evidence = evidenceFromFilmsInCommon(low, high);
    expect(evidence).toEqual({ agreements: FILMS, disagreements: 0 });
    const c = compatibility(evidence, PROTOTYPE_PRIOR);
    expect(c.estimate).toBeGreaterThan(0.8);
    // Even the low end of the interval is above the average pair.
    expect(c.interval.low).toBeGreaterThan(PROTOTYPE_PRIOR.mean);
  });

  it('given an IMDb profile (1 to 10) and a Letterboxd one (0.5 to 5) with the same order, when they are compared, then compatibility is high', () => {
    const imdb = history(ratings(9, 6), IMDB);
    const letterboxd = history(ratings(3.5, 2.5));
    const evidence = evidenceFromFilmsInCommon(imdb, letterboxd);
    expect(evidence).toEqual({ agreements: FILMS, disagreements: 0 });
    expect(compatibility(evidence, PROTOTYPE_PRIOR).estimate).toBeGreaterThan(0.8);
  });

  it('given the same two people with the order reversed for one of them, when they are compared, then compatibility is low', () => {
    const evidence = evidenceFromFilmsInCommon(history(ratings(3, 2)), history(ratings(4, 5)));
    expect(evidence).toEqual({ agreements: 0, disagreements: FILMS });
    expect(compatibility(evidence, PROTOTYPE_PRIOR).estimate).toBeLessThan(0.3);
  });
});
