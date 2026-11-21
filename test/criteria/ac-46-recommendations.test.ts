import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { filmKey } from '#domain/history.ts';
import { recommend } from '#domain/recommendations.ts';
import { expected, predict, tasteProfile } from '#domain/taste-profile.ts';
import { en } from '#ui/i18n/en.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';
import { PROTOTYPE_TASTE } from '../fakes/population.ts';

const reference: ReferencePopulation = JSON.parse(
  readFileSync('test/fixtures/population/reference.json', 'utf8'),
);
const population = asPopulation(reference);

const drama = (n: number) =>
  catalogFilm(`Q-drama-${n}`, `Drama ${n}`, 2000, { genres: ['Q-drama'] });
const horror = (n: number) =>
  catalogFilm(`Q-horror-${n}`, `Horror ${n}`, 2000, { genres: ['Q-horror'] });

// Loves dramas, dislikes horror. "Seen elsewhere" was watched but not recognized in the catalog.
const RATED: [CatalogFilm, number][] = Array.from(
  { length: 10 },
  (_, i): [CatalogFilm, number][] => [
    [drama(i), 5],
    [horror(i), 1],
  ],
).flat();
const HISTORY = history([
  ...RATED.map(([f, r]): [string, number] => [f.title, r]),
  ['Seen elsewhere', 4],
]);
const RECOGNIZED = new Map(RATED.map(([f]) => [filmKey({ title: f.title, year: 2000 }), f]));
const CANDIDATES = [
  drama(0), // watched and recognized
  catalogFilm('Q-other-id', 'Seen Elsewhere', 2001, { genres: ['Q-drama'] }), // watched, not recognized
  ...Array.from({ length: 5 }, (_, i) => drama(100 + i)),
  ...Array.from({ length: 5 }, (_, i) => horror(100 + i)),
];

describe('AC-46 · Recommendations', () => {
  it('given a profile with ratings, when recommendations are asked for, then films they have not watched come out, each with a prediction and an interval', () => {
    const found = recommend(HISTORY, RECOGNIZED, CANDIDATES, population, 6) ?? [];
    expect(found).toHaveLength(6);
    // The dramas come first: that is what this person likes.
    expect(found.slice(0, 5).map((r) => r.film.id)).toEqual(
      Array.from({ length: 5 }, (_, i) => `Q-drama-${100 + i}`).sort(),
    );
    for (const { prediction, stars } of found) {
      expect(prediction.interval.level).toBe(0.9);
      expect(prediction.interval.low).toBeLessThan(prediction.estimate);
      expect(prediction.interval.high).toBeGreaterThan(prediction.estimate);
      // In stars, on the scale of the export and within it.
      expect(stars?.interval.low).toBeGreaterThanOrEqual(0.5);
      expect(stars?.interval.high).toBeLessThanOrEqual(5);
    }
    expect(found[0]?.stars?.estimate).toBeGreaterThan(found[5]?.stars?.estimate ?? 5);
  });

  it('given films the person watched, recognized or not, when recommendations are asked for, then none of them comes out', () => {
    const ids = (recommend(HISTORY, RECOGNIZED, CANDIDATES, population, 100) ?? []).map(
      (r) => r.film.id,
    );
    expect(ids).toHaveLength(10);
    expect(ids).not.toContain('Q-drama-0');
    // Same title, a year off: the same film under another id, not recommended back.
    expect(ids).not.toContain('Q-other-id');
  });

  it('given many candidates, when they are ordered, then the order is the one of the full predictions', () => {
    const profile = tasteProfile(
      HISTORY,
      RECOGNIZED,
      population,
      population.taste ?? PROTOTYPE_TASTE,
    );
    const unwatched = CANDIDATES.slice(2);
    for (const film of unwatched) {
      // The cheap number used to order is the estimate of the full prediction, to the last digit.
      expect(expected(profile, film, population)).toBe(predict(profile, film, population).estimate);
    }
    const byFullPrediction = [...unwatched]
      .sort(
        (a, b) =>
          predict(profile, b, population).estimate - predict(profile, a, population).estimate ||
          (a.id < b.id ? -1 : 1),
      )
      .map((f) => f.id);
    const found = recommend(HISTORY, RECOGNIZED, CANDIDATES, population, 100) ?? [];
    expect(found.map((r) => r.film.id)).toEqual(byFullPrediction);
  });

  it('given a population without fitted settings, when recommendations are asked for, then there are none to give', () => {
    const { taste: _taste, ...unfitted } = reference;
    expect(recommend(HISTORY, RECOGNIZED, CANDIDATES, asPopulation(unfitted), 6)).toBeNull();
  });

  it('given a prediction, when it is shown, then it is given in stars with its range', () => {
    expect(en.recommendations.predicted(4.24, 3.1, 5)).toBe('About 4.2★, between 3.1★ and 5★');
    expect(en.nav.recommendations).toBe('Watch next');
  });
});
