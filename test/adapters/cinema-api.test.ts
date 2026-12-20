import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readCinemaApi } from '#adapters/cinemas/cinema-api.ts';
import { ownBillboardFrom, ownFileFrom } from '#adapters/cinemas/own-file.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex } from '#domain/film-recognition.ts';

const films = JSON.parse(readFileSync('test/fixtures/catalog/films.json', 'utf8')) as CatalogFilm[];
const API = 'http://cinema-api.test';

// Synthetic answers in the shape of the cinema-api contract; no real listing.
const source = (id: string, name: string, status = 'ok') => ({
  id,
  name,
  status,
  website: `https://${id}.example/`,
});
const cinema = (id: string, name: string, city: string, zone: string | null, website?: string) => ({
  id,
  name,
  city,
  zone,
  website: website ?? null,
});
const showtime = (
  at: string,
  cinemaId: string,
  chain: string | null,
  title: string,
  year?: number,
) => ({
  starts_at: at,
  ticket_url: `https://tickets.example/${cinemaId}`,
  movie: { title, year: year ?? null },
  cinema: { id: cinemaId, chain },
});

const pages: Record<string, unknown> = {
  '/v1/sources': {
    data: [source('uno', 'Uno'), source('sala-sola', 'Sala Sola'), source('dos', 'Dos', 'no_data')],
    meta: { updated_at: '2026-12-18T09:15:00-03:00', next_cursor: null },
  },
  '/v1/cinemas?limit=500': {
    data: [cinema('uno-norte', 'Uno Norte', 'Tigre', 'north', 'https://uno.example/norte')],
    meta: { next_cursor: 'a b' },
  },
  '/v1/cinemas?limit=500&cursor=a+b': {
    data: [
      cinema('uno-lejos', 'Uno Lejos', 'Rosario', null),
      cinema('sala-sola', 'Sala Sola', 'CABA', null),
    ],
    meta: { next_cursor: null },
  },
  '/v1/showtimes?date=2026-12-18&limit=500': {
    data: [
      showtime('2026-12-18T19:30:00-03:00', 'uno-norte', 'uno', 'Mar de fondo'),
      showtime('2026-12-18T20:00:00-03:00', 'uno-lejos', 'uno', 'Mar de fondo'),
      showtime('mañana', 'uno-norte', 'uno', 'Sin hora'),
      null,
    ],
    meta: { next_cursor: 'p2' },
  },
  '/v1/showtimes?date=2026-12-18&limit=500&cursor=p2': {
    data: [showtime('2026-12-18T21:00:00-03:00', 'sala-sola', null, 'Nadie la tiene')],
    meta: { next_cursor: null },
  },
  '/v1/showtimes?date=2026-12-19&limit=500': {
    data: [showtime('2026-12-19T00:40:00-03:00', 'uno-norte', 'uno', 'Un film', 1987)],
    meta: { next_cursor: null },
  },
};
const asking = (answers: Record<string, unknown>) => async (url: string) =>
  answers[url.replace(API, '')] ?? null;
const days = ['2026-12-18', '2026-12-19'];

describe('reading the showtimes from cinema-api', () => {
  it('gives every screening of the Buenos Aires cinemas, following every page', async () => {
    const read = await readCinemaApi(API, days, asking(pages));
    expect(read?.chains).toEqual([
      {
        name: 'Uno',
        site: 'https://uno.example/',
        screenings: [
          {
            cinema: 'Uno Norte',
            day: '2026-12-18',
            time: '19:30',
            title: 'Mar de fondo',
            year: null,
            link: 'https://uno.example/norte',
          },
          {
            cinema: 'Uno Norte',
            day: '2026-12-19',
            time: '00:40',
            title: 'Un film',
            year: 1987,
            link: 'https://uno.example/norte',
          },
        ],
      },
      {
        name: 'Sala Sola',
        site: 'https://sala-sola.example/',
        screenings: [
          {
            cinema: 'Sala Sola',
            day: '2026-12-18',
            time: '21:00',
            title: 'Nadie la tiene',
            year: null,
            link: 'https://tickets.example/sala-sola',
          },
        ],
      },
      { name: 'Dos', site: 'https://dos.example/', screenings: null },
    ]);
    // When the cinemas were read, which can be hours before the job asks.
    expect(read?.updated).toEqual(new Date('2026-12-18T12:15:00Z'));
    expect(read?.places).toEqual({
      'Uno Norte': { city: 'Buenos Aires', zone: 'north' },
      'Sala Sola': { city: 'Buenos Aires', zone: 'city' },
    });
  });

  it('is null when any part cannot be read, so half a bill is never published', async () => {
    for (const path of Object.keys(pages)) {
      const answers = { ...pages, [path]: null };
      expect(await readCinemaApi(API, days, asking(answers)), path).toBeNull();
    }
  });

  it('stops on a cursor that never ends', async () => {
    const loop = { data: [], meta: { next_cursor: 'again' } };
    const ask = async (url: string) => (url.includes('/v1/cinemas') ? loop : asking(pages)(url));
    expect(await readCinemaApi(API, days, ask)).toBeNull();
  });

  it('recognizes a film the API gives no year as one that opens now, without showing a made-up year', async () => {
    const read = await readCinemaApi(API, days, asking(pages));
    const asked: [string, number | null][] = [];
    const file = await ownFileFrom(
      read?.chains ?? [],
      films,
      async (title, year) => {
        asked.push([title, year]);
        return null;
      },
      new Date('2026-12-18T15:00:00Z'),
      read?.places,
    );
    expect(file.films.map((f) => [f.title, f.year, f.catalog])).toEqual([
      ['Mar de fondo', null, 'Q900008'],
      ['Nadie la tiene', null, null],
      ['Un film', 1987, null],
    ]);
    expect(asked).toEqual([
      ['Un film', 1987],
      ['Nadie la tiene', 2026],
    ]);
    expect(file.missing).toEqual(['Dos']);

    const billboard = ownBillboardFrom(file, buildIndex(films), '2026-12-18');
    expect(billboard?.credits).toEqual([
      { name: 'Uno', url: 'https://uno.example/' },
      { name: 'Sala Sola', url: 'https://sala-sola.example/' },
    ]);
    expect(billboard?.cinemas).toEqual(read?.places);
  });
});
