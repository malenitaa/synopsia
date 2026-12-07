import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { filmKey } from '#domain/history.ts';
import { type Billboard, type FilmOnTheBill, orderTheBill } from '#domain/showtimes.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

const population = asPopulation(
  JSON.parse(
    readFileSync('test/fixtures/population/reference.json', 'utf8'),
  ) as ReferencePopulation,
);

const drama = (n: number) =>
  catalogFilm(`Q-drama-${n}`, `Drama ${n}`, 2000, { genres: ['Q-drama'] });
const horror = (n: number) =>
  catalogFilm(`Q-horror-${n}`, `Horror ${n}`, 2000, { genres: ['Q-horror'] });

// Loves dramas, dislikes horror.
const RATED: [CatalogFilm, number][] = Array.from(
  { length: 10 },
  (_, i): [CatalogFilm, number][] => [
    [drama(i), 5],
    [horror(i), 1],
  ],
).flat();
const HISTORY = history(RATED.map(([f, r]): [string, number] => [f.title, r]));
const RECOGNIZED = new Map(RATED.map(([f]) => [filmKey({ title: f.title, year: 2000 }), f]));

const on = (catalog: CatalogFilm | null, title = catalog?.title ?? 'Unknown'): FilmOnTheBill => ({
  title,
  year: 2026,
  catalog,
  screenings: [{ cinema: 'Sala Uno', day: '2026-12-07', time: '20:00' }],
});

const BILL: Billboard = {
  updated: '2026-12-07T10:00:00',
  credits: [],
  missing: [],
  films: [
    on(horror(100)),
    on(null, 'Not in the catalog'),
    on(drama(0)), // already watched
    on(drama(100)),
    on(horror(101)),
    on(drama(101)),
  ],
};

describe('the showtimes, for one person', () => {
  it('orders the films on the bill by how much the model predicts they would like them, each with its interval', () => {
    const ordered = orderTheBill(BILL, HISTORY, RECOGNIZED, population);
    expect(ordered?.ranked.map((r) => r.film.catalog?.id)).toEqual([
      'Q-drama-100',
      'Q-drama-101',
      'Q-horror-100',
      'Q-horror-101',
    ]);
    for (const { film, recommendation } of ordered?.ranked ?? []) {
      expect(recommendation.film.id).toBe(film.catalog?.id);
      expect(recommendation.prediction.interval.level).toBe(0.9);
      expect(recommendation.prediction.interval.low).toBeLessThan(
        recommendation.prediction.estimate,
      );
      expect(recommendation.stars?.interval.high).toBeLessThanOrEqual(5);
    }
  });

  it('keeps the films it cannot predict, a film already watched or one not in the catalog, after the rest', () => {
    const ordered = orderTheBill(BILL, HISTORY, RECOGNIZED, population);
    expect(ordered?.rest.map((f) => f.title)).toEqual(['Not in the catalog', 'Drama 0']);
  });

  it('is null when the population has not been fitted', () => {
    expect(orderTheBill(BILL, HISTORY, RECOGNIZED, { ...population, taste: null })).toBeNull();
  });
});
