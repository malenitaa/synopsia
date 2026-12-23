import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { filmKey } from '#domain/history.ts';
import {
  areasOf,
  type Billboard,
  citiesOf,
  clockInBuenosAires,
  daysOf,
  type FilmOnTheBill,
  filmFrom,
  filmIn,
  orderTheBill,
} from '#domain/showtimes.ts';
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
  cinemas: {},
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

describe('the showtimes of one place', () => {
  const at = (cinema: string, day: string): FilmOnTheBill['screenings'][number] => ({
    cinema,
    day,
    time: '20:00',
  });
  const film = (title: string, ...screenings: FilmOnTheBill['screenings']): FilmOnTheBill => ({
    title,
    year: 2026,
    catalog: null,
    screenings,
  });
  const cinemas: Billboard['cinemas'] = {
    'Sala Centro': { city: 'Buenos Aires', zone: 'city', area: 'Palermo' },
    'Sala Once': { city: 'Buenos Aires', zone: 'city', area: 'Almagro' },
    'Sala Norte': { city: 'Buenos Aires', zone: 'north', area: 'Pilar' },
    'Sala Sur': { city: 'Buenos Aires', zone: 'south', area: 'Lomas de Zamora' },
    'Sala Sin Barrio': { city: 'Buenos Aires', zone: 'city', area: null },
    'Sala Sin Zona': { city: 'Buenos Aires', zone: null, area: null },
    'Sala Rosario': { city: 'Rosario', zone: 'city', area: null },
  };
  const both = film('Both', at('Sala Centro', '2026-12-07'), at('Sala Norte', '2026-12-08'));

  it('lists the cities, and the areas of a city by name, the ones around it apart from its own', () => {
    expect(citiesOf(cinemas)).toEqual(['Buenos Aires', 'Rosario']);
    expect(areasOf(cinemas, 'Buenos Aires')).toEqual([
      { part: 'city', areas: ['Almagro', 'Palermo'] },
      { part: 'around', areas: ['Lomas de Zamora', 'Pilar'] },
    ]);
    expect(areasOf(cinemas, 'Rosario')).toEqual([{ part: 'city', areas: [] }]);
  });

  it('keeps only the screenings of the place, and no film with none left', () => {
    expect(filmIn(both, cinemas, { city: 'Buenos Aires', part: 'around', area: 'Pilar' })).toEqual(
      film('Both', at('Sala Norte', '2026-12-08')),
    );
    expect(filmIn(both, cinemas, { city: 'Buenos Aires', part: null, area: null })).toEqual(both);
    expect(filmIn(both, cinemas, { city: 'Buenos Aires', part: 'city', area: null })).toEqual(
      film('Both', at('Sala Centro', '2026-12-07')),
    );
    expect(
      filmIn(both, cinemas, { city: 'Buenos Aires', part: 'city', area: 'Almagro' }),
    ).toBeNull();
    expect(filmIn(both, cinemas, { city: 'Rosario', part: null, area: null })).toBeNull();
  });

  it('shows a cinema with no known zone only when the whole city is picked', () => {
    const unplaced = film('Unplaced', at('Sala Sin Zona', '2026-12-07'));
    expect(filmIn(unplaced, cinemas, { city: 'Buenos Aires', part: null, area: null })).toEqual(
      unplaced,
    );
    expect(
      filmIn(unplaced, cinemas, { city: 'Buenos Aires', part: 'city', area: null }),
    ).toBeNull();
  });
});

describe('the showtimes from now on', () => {
  const at = (day: string, time: string) => ({ cinema: 'Sala Uno', day, time });
  const film: FilmOnTheBill = {
    title: 'Any',
    year: 2026,
    catalog: null,
    screenings: [at('2026-12-07', '15:00'), at('2026-12-07', '18:30'), at('2026-12-09', '00:10')],
  };

  it('reads the clock of Buenos Aires, whatever the one of the person', () => {
    expect(clockInBuenosAires(new Date('2026-12-08T02:05:00Z'))).toEqual({
      day: '2026-12-07',
      time: '23:05',
    });
    expect(clockInBuenosAires(new Date('2026-12-08T03:00:00Z'))).toEqual({
      day: '2026-12-08',
      time: '00:00',
    });
  });

  it('leaves out what already started, so the first screening is the next one', () => {
    const now = { day: '2026-12-07', time: '15:01' };
    expect(filmFrom(film, now, null)?.screenings).toEqual(film.screenings.slice(1));
    expect(filmFrom(film, { day: '2026-12-07', time: '15:00' }, null)).toEqual(film);
    expect(filmFrom(film, { day: '2026-12-10', time: '00:00' }, null)).toBeNull();
  });

  it('keeps one day when a day is picked, and no film with nothing on that day', () => {
    const now = { day: '2026-12-07', time: '10:00' };
    expect(filmFrom(film, now, '2026-12-09')?.screenings).toEqual([at('2026-12-09', '00:10')]);
    expect(filmFrom(film, now, '2026-12-08')).toBeNull();
  });

  it('lists the days with something still to come, in order', () => {
    expect(daysOf([film], { day: '2026-12-07', time: '10:00' })).toEqual([
      '2026-12-07',
      '2026-12-09',
    ]);
    expect(daysOf([film], { day: '2026-12-07', time: '19:00' })).toEqual(['2026-12-09']);
  });
});
