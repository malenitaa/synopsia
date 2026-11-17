import { describe, expect, it } from 'vitest';
import { seededRandom } from '#adapters/random/seeded-random.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { fitCompatibility, STRENGTHS } from '#domain/fit-compatibility.ts';
import type { HeldOutPerson } from '#domain/fit-taste.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { fakePopulation, PROTOTYPE_TASTE } from '../fakes/population.ts';

const FILMS: CatalogFilm[] = Array.from({ length: 200 }, (_, i) =>
  catalogFilm(`Q${i}`, `Film ${i}`, 1990, { genres: [i % 2 ? 'Q-drama' : 'Q-horror'] }),
);
const REFERENCE = FILMS.slice(0, 40);

/** Half the people love dramas and hate horror, half the other way round, with noise. */
function syntheticPeople(count: number, seed: number): HeldOutPerson[] {
  const random = seededRandom(seed);
  const normal = () =>
    Math.sqrt(-2 * Math.log(1 - random.next())) * Math.cos(2 * Math.PI * random.next());
  return Array.from({ length: count }, (_, person) => {
    const lovesDrama = person % 2 === 0;
    const rated = FILMS.filter(() => random.next() < 0.5).map((film) => {
      const isDrama = film.genres[0] === 'Q-drama';
      return { film, value: (isDrama === lovesDrama ? 0.8 : -0.8) + 0.8 * normal() };
    });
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
const TASTE = { ...PROTOTYPE_TASTE, noise: 0.64 };
const PEOPLE = syntheticPeople(80, 5);
const fit = () =>
  fitCompatibility(PEOPLE, population, TASTE, REFERENCE, seededRandom(9), { minInCommon: 20 });
const FIT = fit();

describe('fitting where the compatibility of a pair starts', () => {
  it('finds that profiles that predict more agreement go with more agreement on hidden films', () => {
    expect(FIT.settings.line.slope).toBeGreaterThan(0);
    expect(FIT.evaluation.pairs).toBeGreaterThan(100);
    expect(FIT.evaluation.hidden).toBeGreaterThan(100);
  });

  it('chooses how many films the start is worth among the strengths it tries', () => {
    expect(STRENGTHS).toContain(FIT.settings.strength);
  });

  it('predicts hidden films better than always the base rate, and better than starting every pair at it', () => {
    const { brier, baseBrier, flatBrier } = FIT.evaluation;
    expect(brier).toBeLessThan(baseBrier);
    expect(brier).toBeLessThan(flatBrier);
  });

  it('is calibrated: what it says is close to what happens', () => {
    const { calibration, calibrationError } = FIT.evaluation;
    expect(calibration.length).toBeGreaterThan(1);
    for (const bin of calibration) {
      expect(bin.weight).toBeGreaterThan(0);
      expect(bin.said).toBeGreaterThanOrEqual(0);
      expect(bin.said).toBeLessThanOrEqual(1);
    }
    expect(calibrationError).toBeLessThan(0.1);
  });

  it('gives the same result on two runs over the same people and seed', () => {
    expect(fit()).toEqual(FIT);
  });

  it('refuses to fit when no pair has enough films in common', () => {
    expect(() =>
      fitCompatibility(PEOPLE, population, TASTE, REFERENCE, seededRandom(9), {
        minInCommon: 10_000,
      }),
    ).toThrow(/in common/);
  });
});
