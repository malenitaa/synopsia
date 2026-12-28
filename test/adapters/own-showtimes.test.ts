import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OWN_FORMAT, ownBillboardFrom, ownFileFrom } from '#adapters/cinemas/own-file.ts';
import { placesOf } from '#adapters/cinemas/places.ts';
import type { ChainScreening } from '#adapters/cinemas/screening.ts';
import { readShowtimesResponse } from '#adapters/showtimes-api/protocol.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex } from '#domain/film-recognition.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const films = JSON.parse(readFileSync('test/fixtures/catalog/films.json', 'utf8')) as CatalogFilm[];
const index = buildIndex(films);

const at = (
  cinema: string,
  day: string,
  time: string,
  title: string,
  year: number | null,
): ChainScreening => ({ cinema, day, time, title, year, link: `https://cinema.example/${day}` });

describe('the showtimes file the scheduled job writes', () => {
  const now = new Date('2026-12-07T15:00:00Z');

  it('puts the same film from two chains together, recognized by its Spanish title', async () => {
    const file = await ownFileFrom(
      [
        {
          name: 'Atlas',
          screenings: [at('Atlas Uno', '2026-12-07', '19:30', 'Mar de fondo', 2026)],
        },
        {
          name: 'Cinemark Hoyts',
          screenings: [
            at('Cinemark Hoyts Dos', '2026-12-08', '21:00', 'MAR DE FONDO', 2026),
            at('Cinemark Hoyts Dos', '2026-12-08', '21:00', 'MAR DE FONDO', 2026),
          ],
        },
      ],
      films,
      async () => null,
      now,
    );
    expect(file).toEqual({
      format: OWN_FORMAT,
      updated: '2026-12-07T15:00:00.000Z',
      credits: [
        { name: 'Atlas', url: 'https://www.atlascines.com/' },
        { name: 'Cinemark Hoyts', url: 'https://www.cinemark.com.ar/' },
      ],
      missing: [],
      cinemas: {
        'Atlas Uno': { city: 'Buenos Aires', zone: null, area: null },
        'Cinemark Hoyts Dos': { city: 'Buenos Aires', zone: null, area: null },
      },
      films: [
        {
          title: 'Mar de fondo',
          year: 2026,
          catalog: 'Q900008',
          screenings: [
            {
              cinema: 'Atlas Uno',
              day: '2026-12-07',
              time: '19:30',
              link: 'https://cinema.example/2026-12-07',
            },
            {
              cinema: 'Cinemark Hoyts Dos',
              day: '2026-12-08',
              time: '21:00',
              link: 'https://cinema.example/2026-12-08',
            },
          ],
        },
      ],
    });
  });

  it('asks TMDB only for the titles the catalog does not find, and keeps a film neither finds', async () => {
    const asked: string[] = [];
    const file = await ownFileFrom(
      [
        {
          name: 'Atlas',
          screenings: [
            at('Atlas Uno', '2026-12-07', '18:00', 'El faro austral', 2019),
            at('Atlas Uno', '2026-12-07', '20:00', 'Mar de fondo', 2026),
            at('Atlas Uno', '2026-12-07', '22:00', 'Nadie la tiene', 2026),
          ],
        },
      ],
      films,
      async (title) => {
        asked.push(title);
        return title === 'El faro austral' ? '900001' : null;
      },
      now,
    );
    expect(asked).toEqual(['El faro austral', 'Nadie la tiene']);
    expect(file.films.map((f) => [f.title, f.catalog])).toEqual([
      ['El faro austral', 'Q900001'],
      ['Mar de fondo', 'Q900008'],
      ['Nadie la tiene', null],
    ]);
  });

  it('names a chain that could not be read', async () => {
    const file = await ownFileFrom(
      [
        { name: 'Atlas', screenings: null },
        { name: 'Cinemark Hoyts', screenings: [] },
      ],
      films,
      async () => null,
      now,
    );
    expect(file.missing).toEqual(['Atlas']);
    expect(file.credits.map((c) => c.name)).toEqual(['Cinemark Hoyts']);
  });
});

describe('the billboard from that file', () => {
  const file = {
    format: OWN_FORMAT,
    updated: '2026-12-07T15:00:00.000Z',
    credits: [{ name: 'Atlas', url: 'https://www.atlascines.com/' }],
    missing: ['Cinemark Hoyts'],
    cinemas: {
      'Atlas Uno': { city: 'Buenos Aires', zone: 'south', area: 'Lomas de Zamora' },
      Bad: { city: 7, zone: 'moon' },
    },
    films: [
      {
        title: 'Mar de fondo',
        year: 2026,
        catalog: 'Q900008',
        screenings: [
          { cinema: 'Atlas Uno', day: '2026-12-06', time: '19:30', link: null },
          {
            cinema: 'Atlas Uno',
            day: '2026-12-07',
            time: '19:30',
            link: 'https://www.atlascines.com/pelicula/mar-de-fondo',
          },
          { cinema: 'Atlas Uno', day: '2026-12-14', time: '19:30', link: null },
        ],
      },
      {
        title: 'Nadie la tiene',
        year: null,
        catalog: 'Q123456789',
        screenings: [
          { cinema: 'Atlas Uno', day: '2026-12-08', time: '18:00', link: 'javascript:alert(1)' },
        ],
      },
      { title: 'Sin funciones', year: 2026, catalog: null, screenings: [] },
      { title: 42, screenings: [] },
    ],
  };

  it('keeps the seven days from today, gives the time in Buenos Aires, shows a recognized film by its catalog title, and links only to https pages', () => {
    const billboard = ownBillboardFrom(file, index, '2026-12-07');
    expect(billboard).toEqual({
      updated: '2026-12-07T12:00',
      credits: [{ name: 'Atlas', url: 'https://www.atlascines.com/' }],
      missing: ['Cinemark Hoyts'],
      cinemas: { 'Atlas Uno': { city: 'Buenos Aires', zone: 'south', area: 'Lomas de Zamora' } },
      films: [
        {
          title: 'Mar de fondo',
          year: 2026,
          catalog: index.byId.get('Q900008'),
          screenings: [
            {
              cinema: 'Atlas Uno',
              day: '2026-12-07',
              time: '19:30',
              link: 'https://www.atlascines.com/pelicula/mar-de-fondo',
            },
          ],
        },
        {
          title: 'Nadie la tiene',
          year: null,
          catalog: null,
          screenings: [{ cinema: 'Atlas Uno', day: '2026-12-08', time: '18:00' }],
        },
      ],
    });
  });

  it('links only to the sites of the chains, and credits a chain with its own site, whatever the file says', () => {
    const at = (time: string, link: string) => ({
      cinema: 'Atlas Uno',
      day: '2026-12-07',
      time,
      link,
    });
    const planted = {
      ...file,
      credits: [
        { name: 'Atlas', url: 'https://evil.example/' },
        { name: 'Another', url: 'https://evil.example/' },
        { name: 'constructor', url: 'https://evil.example/' },
      ],
      films: [
        {
          title: 'Mar de fondo',
          year: 2026,
          catalog: null,
          screenings: [
            at('18:00', 'https://evil.example/x'),
            at('19:00', 'https://www.atlascines.com/pelicula/mar-de-fondo'),
            at('20:00', 'https://www.cinemark.com.ar/pelicula/mar-de-fondo'),
          ],
        },
      ],
    };
    const billboard = ownBillboardFrom(planted, index, '2026-12-07');
    expect(billboard?.films[0]?.screenings.map((s) => s.link)).toEqual([
      undefined,
      'https://www.atlascines.com/pelicula/mar-de-fondo',
      'https://www.cinemark.com.ar/pelicula/mar-de-fondo',
    ]);
    expect(billboard?.credits).toEqual([{ name: 'Atlas', url: 'https://www.atlascines.com/' }]);
  });

  it('finds the area of a cinema here when the file was written without it, through to the browser', () => {
    const films = [
      {
        title: 'Mar de fondo',
        year: 2026,
        catalog: null,
        screenings: [{ cinema: 'Cinemark Hoyts Palermo', day: '2026-12-07', time: '20:00' }],
      },
    ];
    const cinemas = { 'Cinemark Hoyts Palermo': { city: 'Buenos Aires', zone: 'city' } };
    const billboard = ownBillboardFrom({ ...file, films, cinemas }, index, '2026-12-07');
    const read = readShowtimesResponse(JSON.parse(JSON.stringify(billboard)));
    expect(read?.cinemas).toEqual({
      'Cinemark Hoyts Palermo': { city: 'Buenos Aires', zone: 'city', area: 'Palermo' },
    });
  });

  it('keeps the title the cinemas show a recognized film under, when it is another, through to the browser', () => {
    const spanish = buildIndex([catalogFilm('Q1', 'Undertow', 2026)]);
    const screenings = [{ cinema: 'Atlas Uno', day: '2026-12-07', time: '20:00', link: null }];
    const films = [
      { title: 'Mar de fondo', year: 2026, catalog: 'Q1', screenings },
      { title: 'Nadie la tiene', year: 2026, catalog: null, screenings },
    ];
    const billboard = ownBillboardFrom({ ...file, films }, spanish, '2026-12-07');
    const read = readShowtimesResponse(JSON.parse(JSON.stringify(billboard)));
    expect(read?.films.map((f) => [f.title, f.spanishTitle])).toEqual([
      ['Nadie la tiene', undefined],
      ['Undertow', 'Mar de fondo'],
    ]);
  });

  it('is null for something that is not that file', () => {
    expect(ownBillboardFrom({ ...file, format: 'other' }, index, '2026-12-07')).toBeNull();
    expect(ownBillboardFrom(null, index, '2026-12-07')).toBeNull();
  });
});

describe('where each cinema is', () => {
  it('knows the city, zone and area of the cinemas the sources list, and leaves those of the rest open', () => {
    expect(
      placesOf([
        'Atlas Caballito',
        'Cinemark Hoyts Unicenter',
        'Multiplex Canning',
        'Sala Inventada',
      ]),
    ).toEqual({
      'Atlas Caballito': { city: 'Buenos Aires', zone: 'city', area: 'Caballito' },
      'Cinemark Hoyts Unicenter': { city: 'Buenos Aires', zone: 'north', area: 'Martínez' },
      'Multiplex Canning': { city: 'Buenos Aires', zone: 'south', area: 'Canning' },
      'Sala Inventada': { city: 'Buenos Aires', zone: null, area: null },
    });
  });
});

describe('cinemas named like the keys every object has', () => {
  const names = ['constructor', 'toString', '__proto__'];

  it('are placed like any other cinema the sources do not list', () => {
    const places = placesOf(names);
    expect(Object.keys(places).sort()).toEqual([...names].sort());
    for (const name of names)
      expect(Object.getOwnPropertyDescriptor(places, name)?.value).toEqual({
        city: 'Buenos Aires',
        zone: null,
        area: null,
      });
  });

  it('reach the browser with the billboard still readable', () => {
    const file = {
      format: OWN_FORMAT,
      updated: '2026-12-07T15:00:00Z',
      credits: [],
      missing: [],
      cinemas: {},
      films: [
        {
          title: 'Ruido blanco',
          year: 2026,
          catalog: null,
          screenings: names.map((cinema) => ({ cinema, day: '2026-12-07', time: '20:00' })),
        },
      ],
    };
    const billboard = ownBillboardFrom(file, index, '2026-12-07');
    const read = readShowtimesResponse(JSON.parse(JSON.stringify(billboard)));
    expect(read).not.toBeNull();
    expect(Object.keys(read?.cinemas ?? {}).sort()).toEqual([...names].sort());
    expect(read?.films[0]?.screenings).toHaveLength(3);
  });
});
