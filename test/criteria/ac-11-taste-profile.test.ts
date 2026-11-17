import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import { filmKey } from '#domain/history.ts';
import { KINDS, predict, preferences, tasteProfile } from '#domain/taste-profile.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';
import { fakePopulation, PROTOTYPE_TASTE } from '../fakes/population.ts';

type Rated = [film: CatalogFilm, rating: number | null];

/** A history of synthetic catalog films, and where each one is in the catalog. */
function profileOf(rated: Rated[], population = fakePopulation({})) {
  const h = history(rated.map(([film, rating]) => [film.title, rating]));
  const films = new Map(rated.map(([film]) => [filmKey({ title: film.title, year: 2000 }), film]));
  return tasteProfile(h, films, population, PROTOTYPE_TASTE);
}

const film = (i: number, loved: boolean): CatalogFilm =>
  catalogFilm(
    `Q${loved ? 'L' : 'H'}${i}`,
    `${loved ? 'Loved' : 'Hated'} ${i}`,
    loved ? 1995 : 1972,
    {
      directors: [loved ? 'Q-dir-loved' : 'Q-dir-hated'],
      cast: [loved ? 'Q-actor-loved' : 'Q-actor-hated', `Q-extra-${i}`],
      countries: [loved ? 'Q-AR' : 'Q-US'],
      composers: [loved ? 'Q-comp-loved' : 'Q-comp-hated'],
      genres: [loved ? 'Q-drama' : 'Q-horror'],
    },
  );
const RATED: Rated[] = Array.from({ length: 12 }, (_, i): Rated[] => [
  [film(i, true), 5],
  [film(i, false), 1],
]).flat();

describe('AC-11 · taste profile', () => {
  it('given an imported profile, when the taste profile is built, then there is a preference with an interval for director, cast, decade, genre, country and composer', () => {
    const found = preferences(profileOf(RATED));
    for (const kind of KINDS) {
      const ofKind = found.filter((p) => p.kind === kind);
      expect(ofKind.length, kind).toBeGreaterThan(0);
      for (const p of ofKind) {
        expect(p.interval.level).toBe(0.9);
        expect(p.interval.low).toBeLessThan(p.estimate);
        expect(p.interval.high).toBeGreaterThan(p.estimate);
      }
    }
    const of = (kind: string, id: string) => found.find((p) => p.kind === kind && p.id === id);
    expect(of('decades', '1990')?.estimate).toBeGreaterThan(0);
    expect(of('decades', '1970')?.estimate).toBeLessThan(0);
    expect(of('genres', 'Q-drama')?.estimate).toBeGreaterThan(0);
    expect(of('genres', 'Q-horror')?.estimate).toBeLessThan(0);
  });

  it('given a film the person did not watch, when it is predicted, then the prediction leans to what they like and carries its interval', () => {
    const profile = profileOf(RATED);
    const likeTheLoved = predict(profile, film(99, true), fakePopulation({}));
    const likeTheHated = predict(profile, film(99, false), fakePopulation({}));
    expect(likeTheLoved.estimate).toBeGreaterThan(0.5);
    expect(likeTheHated.estimate).toBeLessThan(-0.5);
    expect(likeTheLoved.interval.level).toBe(0.9);
    expect(likeTheLoved.interval.low).toBeLessThan(likeTheLoved.estimate);
    expect(likeTheLoved.interval.high).toBeGreaterThan(likeTheLoved.estimate);
  });

  it('given a film with nothing the profile knows, when it is predicted, then it is how the film does in general, with the widest interval', () => {
    const profile = profileOf(RATED);
    const unknown = catalogFilm('Q-new', 'New', 2024, { genres: ['Q-western'] });
    const population = fakePopulation({ 'Q-new': { score: 0.3, spread: 0.9 } });
    const p = predict(profile, unknown, population);
    expect(p.estimate).toBe(0.3);
    const half = 1.6448536269514722 * Math.sqrt(PROTOTYPE_TASTE.noise);
    expect(p.interval.high - p.interval.low).toBeCloseTo(2 * half, 9);
    const known = predict(profile, film(99, true), fakePopulation({}));
    expect(known.interval.high - known.interval.low).toBeGreaterThan(2 * half);
  });

  it('given one attribute, when the profile is built, then its preference is the exact posterior', () => {
    // Ratings 5 and 1 are +1 and -1 on the own scale. Only the first film has the genre.
    const profile = profileOf([
      [catalogFilm('Q1', 'One', null, { genres: ['Q-g'] }), 5],
      [catalogFilm('Q2', 'Two', null), 1],
    ]);
    const [genre] = preferences(profile);
    // Posterior mean: x·z / (x² + λ) = 1 / (1 + 2); variance: noise / (1 + 2).
    expect(genre?.estimate).toBeCloseTo(1 / 3, 12);
    const half = 1.6448536269514722 * Math.sqrt(PROTOTYPE_TASTE.noise / 3);
    expect(genre?.interval.high).toBeCloseTo(1 / 3 + half, 12);
  });

  it('given ratings read against how the film does in general, when the profile is built, then it learns what the person adds', () => {
    // Every film is rated as the population rates it: there is nothing personal to learn.
    const population = fakePopulation(
      Object.fromEntries(RATED.map(([f, r]) => [f.id, { score: r === 5 ? 1 : -1, spread: 0.9 }])),
    );
    for (const p of preferences(profileOf(RATED, population))) {
      expect(Math.abs(p.estimate)).toBeLessThan(1e-9);
    }
  });

  it('given more than 600 attributes, when the profile is built, then it keeps the 600 in the most films', () => {
    const many: Rated[] = Array.from(
      { length: 160 },
      (_, i): Rated => [
        catalogFilm(`Q${i}`, `Film ${i}`, 2000, {
          cast: [`Q-a${i}`, `Q-b${i}`, `Q-c${i}`, `Q-d${i}`],
          genres: ['Q-common'],
        }),
        i % 2 ? 5 : 1,
      ],
    );
    const found = preferences(profileOf(many));
    expect(found).toHaveLength(600);
    expect(found.some((p) => p.id === 'Q-common')).toBe(true);
    expect(found.some((p) => p.kind === 'decades' && p.id === '2000')).toBe(true);
  });

  it('given a film liked without a rating, when the profile is built, then it counts too', () => {
    const base = RATED.slice(0, 4);
    const liked = catalogFilm('Q-liked', 'Liked', 2010, { directors: ['Q-new-dir'] });
    const h = history([
      ...base.map(([f, r]): [string, number | null] => [f.title, r]),
      ['Liked', null, { liked: true }],
    ]);
    const films = new Map(
      [...base.map(([f]) => f), liked].map((f) => [filmKey({ title: f.title, year: 2000 }), f]),
    );
    const found = preferences(tasteProfile(h, films, fakePopulation({}), PROTOTYPE_TASTE));
    expect(found.find((p) => p.id === 'Q-new-dir')?.estimate).toBeGreaterThan(0);
  });
});
