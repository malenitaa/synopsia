import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import { filmKey } from '#domain/history.ts';
import { onOwnScale } from '#domain/own-scale.ts';
import { predict, preferences, tasteProfile } from '#domain/taste-profile.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';
import { fakePopulation, PROTOTYPE_TASTE } from '../fakes/population.ts';

const population = fakePopulation({});

// Dramas from Argentina in the nineties, each by a different director, are loved. Horror from
// the US in the seventies is not. Then one more drama by director "One", and ten films by
// director "Ten" with nothing else in common.
const drama = (id: string, director: string): CatalogFilm =>
  catalogFilm(id, id, 1995, { directors: [director], countries: ['Q-AR'], genres: ['Q-drama'] });
const horror = (i: number): CatalogFilm =>
  catalogFilm(`Horror ${i}`, `Horror ${i}`, 1975, {
    directors: [`Q-h${i}`],
    countries: ['Q-US'],
    genres: ['Q-horror'],
  });
const byTen = (i: number): CatalogFilm =>
  catalogFilm(`Ten ${i}`, `Ten ${i}`, 1960 + i * 5, {
    directors: ['Q-ten'],
    countries: [`Q-c${i}`],
    genres: [`Q-g${i}`],
  });

const RATED: [CatalogFilm, number][] = [
  ...Array.from({ length: 10 }, (_, i): [CatalogFilm, number] => [
    drama(`Drama ${i}`, `Q-d${i}`),
    4.5,
  ]),
  ...Array.from({ length: 10 }, (_, i): [CatalogFilm, number] => [horror(i), 1.5]),
  ...Array.from({ length: 10 }, (_, i): [CatalogFilm, number] => [byTen(i), 5]),
  [drama('One', 'Q-one'), 4.5],
];
const HISTORY = history(RATED.map(([f, r]) => [f.title, r]));
const ownScale = onOwnScale(HISTORY);
const profile = tasteProfile(
  HISTORY,
  new Map(RATED.map(([f]) => [filmKey({ title: f.title, year: 2000 }), f])),
  population,
  PROTOTYPE_TASTE,
);
const director = (id: string) =>
  preferences(profile).find((p) => p.kind === 'directors' && p.id === id);

describe('AC-12 · hierarchy', () => {
  it('given a director with a single watched film, when the preference is estimated, then it comes close to that of their genre, decade and country', () => {
    const byOne = predict(profile, drama('New by One', 'Q-one'), population);
    const byNobody = predict(profile, drama('New by nobody', 'Q-unknown'), population);
    // The genre, decade and country carry most of what the dramas got; the director adds little.
    expect(byNobody.estimate).toBeGreaterThan(0.75 * ownScale(4.5));
    expect(Math.abs(byOne.estimate - byNobody.estimate)).toBeLessThan(0.15 * byNobody.estimate);
    // A director seen ten times, with nothing else in common, carries half of it on their own.
    const byTenAlone = predict(
      profile,
      catalogFilm('New by Ten', 'New by Ten', null, { directors: ['Q-ten'] }),
      population,
    );
    expect(byTenAlone.estimate).toBeGreaterThan(0.5 * ownScale(5));
  });

  it('given one director with one film and another with ten, when the preference is estimated, then the interval of the first is wider', () => {
    const one = director('Q-one');
    const ten = director('Q-ten');
    if (!one || !ten) throw new Error('both directors are in the profile');
    expect(one.interval.high - one.interval.low).toBeGreaterThan(
      ten.interval.high - ten.interval.low,
    );
    expect(Math.abs(one.estimate)).toBeLessThan(Math.abs(ten.estimate));
  });
});
