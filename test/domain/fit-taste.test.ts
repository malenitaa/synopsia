import { describe, expect, it } from 'vitest';
import { seededRandom } from '#adapters/random/seeded-random.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import {
  chooseStrengths,
  estimateNoise,
  fitTaste,
  type HeldOutPerson,
  heldOutError,
} from '#domain/fit-taste.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { fakePopulation, PROTOTYPE_TASTE } from '../fakes/population.ts';

const NOISE = 0.5;
const GENRES = ['Q-g1', 'Q-g2', 'Q-g3', 'Q-g4'];

/**
 * Synthetic people: each likes or dislikes each genre by one deviation, and every rating adds
 * noise of variance 0.5. Composers carry nothing: each film has its own pair of them.
 */
function syntheticPeople(count: number, seed: number): HeldOutPerson[] {
  const random = seededRandom(seed);
  const normal = () =>
    Math.sqrt(-2 * Math.log(1 - random.next())) * Math.cos(2 * Math.PI * random.next());
  const films: CatalogFilm[] = Array.from({ length: 300 }, (_, i) =>
    catalogFilm(`Q${i}`, `Film ${i}`, 1950 + (i % 70), {
      genres: [GENRES[i % GENRES.length] as string],
      composers: [`Q-c${i}`, `Q-c${i + 1}`],
    }),
  );
  return Array.from({ length: count }, () => {
    const taste = GENRES.map(() => (random.next() < 0.5 ? -1 : 1));
    const rated = films
      .filter(() => random.next() < 0.3)
      .map((film) => ({
        film,
        value:
          (taste[GENRES.indexOf(film.genres[0] as string)] as number) + Math.sqrt(NOISE) * normal(),
      }));
    const part = (from: number, to: number) =>
      rated.filter((_, i) => i % 10 >= from && i % 10 < to);
    return {
      seen: part(0, 7).map((r) => ({ ...r, weight: 1 })),
      validation: part(7, 8),
      test: part(8, 10),
    };
  });
}

const population = fakePopulation({});
const PEOPLE = syntheticPeople(60, 11);
// Fitting takes a few seconds, so it is done once for the tests that only read its result.
const FIT = fitTaste(PEOPLE, population, PROTOTYPE_TASTE.strengths);

describe('fitting the taste profile on held-out ratings', () => {
  it('estimates the noise of a rating on ratings the profiles did not see', () => {
    const noise = estimateNoise(PEOPLE, population, PROTOTYPE_TASTE.strengths);
    expect(noise).toBeGreaterThan(0.85 * NOISE);
    expect(noise).toBeLessThan(1.15 * NOISE);
  });

  it('chooses strengths that predict the validation ratings at least as well as where it started', () => {
    const start = PROTOTYPE_TASTE.strengths;
    const chosen = chooseStrengths(PEOPLE, population, start);
    expect(chosen).toEqual(FIT.settings.strengths);
    const at = (strengths: typeof start) =>
      heldOutError(PEOPLE, population, { strengths, noise: NOISE }, 'validation').rmse;
    expect(at(chosen)).toBeLessThanOrEqual(at(start));
  }, 30_000);

  it('believes a kind of attribute that carries nothing more slowly than one that carries the taste', () => {
    const chosen = FIT.settings.strengths;
    expect(chosen.composers).toBeGreaterThan(chosen.genres);
  });

  it('beats how the film does in general, and its interval holds about 90% of the test ratings', () => {
    const { settings, test, baselines } = FIT;
    expect(test.rmse).toBeLessThan(baselines.film);
    expect(test.rmse).toBeLessThan(baselines.personMean);
    expect(test.inside).toBeGreaterThan(0.85);
    expect(test.inside).toBeLessThan(0.95);
    expect(settings.noise).toBeGreaterThan(0);
  });

  it('gives the same settings on two runs over the same people', () => {
    const once = FIT;
    const twice = fitTaste(syntheticPeople(60, 11), population, PROTOTYPE_TASTE.strengths);
    expect(twice).toEqual(once);
  }, 30_000);

  it('counts only the ratings of the part asked for', () => {
    const ratings = (part: 'validation' | 'test') =>
      PEOPLE.reduce((sum, p) => sum + p[part].length, 0);
    const settings = { ...PROTOTYPE_TASTE, noise: NOISE };
    expect(heldOutError(PEOPLE, population, settings, 'validation').ratings).toBe(
      ratings('validation'),
    );
    expect(heldOutError(PEOPLE, population, settings, 'test').ratings).toBe(ratings('test'));
  });
});
