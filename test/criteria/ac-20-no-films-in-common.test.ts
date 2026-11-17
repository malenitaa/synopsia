import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { filmKey, type History } from '#domain/history.ts';
import { priorFromProfiles } from '#domain/profile-agreement.ts';
import { tasteProfile } from '#domain/taste-profile.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';
import {
  fakePopulation,
  PROTOTYPE_PRIOR,
  PROTOTYPE_TASTE,
  TEST_LINE,
} from '../fakes/population.ts';

const population = fakePopulation({});
const SETTINGS = { line: TEST_LINE, strength: PROTOTYPE_PRIOR.strength };

const drama = (name: string): CatalogFilm =>
  catalogFilm(name, name, 1995, { countries: ['Q-AR'], genres: ['Q-drama'] });
const horror = (name: string): CatalogFilm =>
  catalogFilm(name, name, 1975, { countries: ['Q-US'], genres: ['Q-horror'] });

/** Twelve dramas and twelve horror films of their own, rated `onDrama` and `onHorror`. */
function person(name: string, onDrama: number, onHorror: number) {
  const rated: [CatalogFilm, number][] = Array.from(
    { length: 12 },
    (_, i): [CatalogFilm, number][] => [
      [drama(`${name} drama ${i}`), onDrama],
      [horror(`${name} horror ${i}`), onHorror],
    ],
  ).flat();
  const h: History = history(rated.map(([f, r]) => [f.title, r]));
  const films = new Map(rated.map(([f]) => [filmKey({ title: f.title, year: 2000 }), f]));
  return { history: h, films, profile: tasteProfile(h, films, population, PROTOTYPE_TASTE) };
}

// Films none of them watched, on which the profiles are compared.
const REFERENCE = Array.from({ length: 10 }, (_, i) => [
  drama(`Ref drama ${i}`),
  horror(`Ref horror ${i}`),
]).flat();
const priorOf = (a: ReturnType<typeof person>, b: ReturnType<typeof person>) =>
  priorFromProfiles(a.profile, b.profile, REFERENCE, population, SETTINGS);

const lovesDrama = person('A', 5, 1);
const alsoLovesDrama = person('B', 4.5, 1.5);
const lovesHorror = person('C', 1, 5);
const width = (c: { interval: { low: number; high: number } }) => c.interval.high - c.interval.low;
const NOTHING = { agreements: 0, disagreements: 0 };

describe('AC-20 · no films in common', () => {
  it('given two profiles with no films in common, when they are compared, then the result comes from the taste profiles', () => {
    expect(evidenceFromFilmsInCommon(lovesDrama.history, alsoLovesDrama.history)).toEqual(NOTHING);
    const alike = compatibility(NOTHING, priorOf(lovesDrama, alsoLovesDrama));
    const apart = compatibility(NOTHING, priorOf(lovesDrama, lovesHorror));
    const base = compatibility(NOTHING, PROTOTYPE_PRIOR);
    expect(alike.estimate).toBeGreaterThan(base.estimate);
    expect(apart.estimate).toBeLessThan(base.estimate);
  });

  it('given two profiles with no films in common, when they are compared, then the interval is wider than with films in common', () => {
    const prior = priorOf(lovesDrama, alsoLovesDrama);
    const shared = Array.from({ length: 30 }, (_, i): [string, number] => [
      `Shared ${i}`,
      i % 2 ? 5 : 1,
    ]);
    const withFilms = compatibility(
      evidenceFromFilmsInCommon(history(shared), history(shared)),
      prior,
    );
    expect(width(compatibility(NOTHING, prior))).toBeGreaterThan(width(withFilms));
  });

  it('given profiles that say nothing about the reference films, when they are compared, then it starts at the base rate', () => {
    const empty = tasteProfile(history([]), new Map(), population, PROTOTYPE_TASTE);
    const prior = priorFromProfiles(empty, empty, REFERENCE, population, SETTINGS);
    // Each is as likely to land above as below their mean: they agree half of the time.
    expect(prior.mean).toBeCloseTo(TEST_LINE.agreementMean, 9);
    expect(prior.strength).toBe(PROTOTYPE_PRIOR.strength);
  });

  it('given no reference films, when they are compared, then it starts at the base rate', () => {
    const prior = priorFromProfiles(
      lovesDrama.profile,
      lovesHorror.profile,
      [],
      population,
      SETTINGS,
    );
    expect(prior.mean).toBe(TEST_LINE.agreementMean);
  });

  it('given a line that would leave the probability outside 0 and 1, when it is applied, then the start stays between 5% and 95%', () => {
    const steep = { ...SETTINGS, line: { ...TEST_LINE, slope: 50 } };
    const alike = priorFromProfiles(
      lovesDrama.profile,
      alsoLovesDrama.profile,
      REFERENCE,
      population,
      steep,
    );
    const apart = priorFromProfiles(
      lovesDrama.profile,
      lovesHorror.profile,
      REFERENCE,
      population,
      steep,
    );
    expect(alike.mean).toBe(0.95);
    expect(apart.mean).toBe(0.05);
  });

  it('given the same two profiles in either order, when they are compared, then the start is the same', () => {
    expect(priorOf(lovesDrama, lovesHorror)).toEqual(priorOf(lovesHorror, lovesDrama));
  });
});
