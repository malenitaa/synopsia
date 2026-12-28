import { describe, expect, it } from 'vitest';
import { ATLAS_URL, atlasScreenings } from '#adapters/cinemas/atlas.ts';
import {
  CINEMARK_API,
  cinemarkMovies,
  cinemarkScreenings,
  cinemarkTheaters,
} from '#adapters/cinemas/cinemark.ts';
import { JOB_USER_AGENT, readJson } from '#adapters/cinemas/read.ts';
import { titleAndYear } from '#adapters/cinemas/screening.ts';
import { tmdbIdFor } from '#adapters/cinemas/tmdb-find.ts';

// Synthetic answers in the shape each chain serves; no real listing.
const atlas = {
  marca: 'Atlas Cines',
  generado: '2026-03-02T15:00:00.000Z',
  complejos: [
    {
      complejo: 'Atlas Sala Norte',
      direccion: 'Calle Inventada 100, CABA',
      pagina: 'https://www.atlascines.com/cines/sala-norte',
      funciones: [
        {
          fecha: '2026-03-02',
          hora: '19:30',
          pelicula: 'Mar de fondo',
          estreno: '2026-02-26',
          pagina_pelicula: 'https://www.atlascines.com/pelicula/mar-de-fondo',
        },
        // Atlas files a screening after midnight under the night it belongs to.
        {
          fecha: '2026-03-02',
          hora: '00:40',
          pelicula: 'Mar de fondo',
          estreno: '2026-02-26',
          pagina_pelicula: 'https://www.atlascines.com/pelicula/mar-de-fondo',
        },
        { fecha: 'mañana', hora: '19:30', pelicula: 'Sin fecha' },
        { fecha: '2026-03-03', hora: '25:00', pelicula: 'Hora imposible' },
        {
          fecha: '2026-03-03',
          hora: '18:00',
          pelicula: 'Un film (1987)',
          estreno: '2026-03-01',
          pagina_pelicula: 'javascript:alert(1)',
        },
      ],
    },
  ],
};

describe('reading a cinema for the scheduled job', () => {
  it('says who it is with a contact, asks once, and gives up on a block instead of retrying', async () => {
    const asked: { url: string; agent: string | null }[] = [];
    const send = (async (url: string, init?: RequestInit) => {
      asked.push({ url, agent: new Headers(init?.headers).get('user-agent') });
      return new Response('<html>challenge</html>', { status: 403 });
    }) as typeof fetch;
    expect(await readJson(ATLAS_URL, send)).toBeNull();
    expect(asked).toEqual([{ url: ATLAS_URL, agent: JOB_USER_AGENT }]);
    expect(JOB_USER_AGENT).toMatch(/^synopsia .*github\.com\/malenitaa\/synopsia/);
  });

  it('is null for an answer that is not JSON', async () => {
    const send = (async () => new Response('<html></html>', { status: 200 })) as typeof fetch;
    expect(await readJson(ATLAS_URL, send)).toBeNull();
  });
});

describe('a title as a cinema writes it', () => {
  it('takes the year written in the title of a reissue over the opening date', () => {
    expect(titleAndYear('DUNA: PARTE DOS (2024)', 2026)).toEqual({
      title: 'DUNA: PARTE DOS',
      year: 2024,
    });
    expect(titleAndYear('Mar de fondo', 2026)).toEqual({ title: 'Mar de fondo', year: 2026 });
    expect(titleAndYear('  ', 2026)).toBeNull();
  });
});

describe('Atlas', () => {
  it('gives each screening its cinema, real day, time, title and link, and drops odd rows', () => {
    expect(atlasScreenings(atlas)).toEqual([
      {
        cinema: 'Atlas Sala Norte',
        day: '2026-03-02',
        time: '19:30',
        title: 'Mar de fondo',
        year: 2026,
        link: 'https://www.atlascines.com/pelicula/mar-de-fondo',
      },
      {
        cinema: 'Atlas Sala Norte',
        day: '2026-03-03',
        time: '00:40',
        title: 'Mar de fondo',
        year: 2026,
        link: 'https://www.atlascines.com/pelicula/mar-de-fondo',
      },
      {
        cinema: 'Atlas Sala Norte',
        day: '2026-03-03',
        time: '18:00',
        title: 'Un film',
        year: 1987,
        link: null,
      },
    ]);
  });

  it('gives no link when it is not to the site of Atlas', () => {
    const [complex] = atlas.complejos;
    const [row] = complex?.funciones ?? [];
    for (const link of [
      'https://evil.example/x',
      'https://www.atlascines.com.evil.example/x',
      'https://www.atlascines.com@evil.example/x',
      'https://www.cinemark.com.ar/pelicula/mar-de-fondo',
      'http://www.atlascines.com/pelicula/mar-de-fondo',
    ]) {
      const source = {
        complejos: [{ ...complex, funciones: [{ ...row, pagina_pelicula: link }] }],
      };
      expect(
        atlasScreenings(source)?.map((s) => s.link),
        link,
      ).toEqual([null]);
    }
  });

  it('is null for something that is not the Atlas file', () => {
    expect(atlasScreenings({ complejos: 'no' })).toBeNull();
    expect(atlasScreenings(null)).toBeNull();
  });

  it('is null when screenings came and none could be read, because the format changed', () => {
    const row = { pelicula: 'Mar de fondo', fecha: '02/03/2026', hora: '19:30' };
    expect(
      atlasScreenings({ complejos: [{ complejo: 'Atlas Sala Norte', funciones: [row] }] }),
    ).toBeNull();
    expect(
      atlasScreenings({ complejos: [{ nombre: 'Atlas Sala Norte', funciones: [row] }] }),
    ).toBeNull();
    expect(
      atlasScreenings({ complejos: [{ complejo: 'Atlas Sala Norte', horarios: [row] }] }),
    ).toBeNull();
  });

  it('still counts as read when its cinemas have nothing on', () => {
    expect(
      atlasScreenings({ complejos: [{ complejo: 'Atlas Sala Norte', funciones: [] }] }),
    ).toEqual([]);
  });
});

describe('Cinemark Hoyts', () => {
  const theaters = {
    data: [
      { id: 900, name: 'Sala Inventada', city: 'CABA' },
      { id: 901, name: 'Otra Sala', city: 'Buenos Aires' },
      { id: 902, name: 'Lejos', city: 'Interior' },
    ],
  };
  const movies = {
    data: [
      {
        corporateId: '5001',
        slug: 'mar-de-fondo',
        title: 'MAR DE FONDO',
        openingDate: '2026-02-26T00:00:00.000Z',
      },
      {
        corporateId: '5002',
        slug: 'ruido-blanco',
        title: 'RUIDO BLANCO (2025)',
        openingDate: '2026-03-01T00:00:00.000Z',
      },
    ],
  };

  it('reads only the cinemas of Buenos Aires and its province', () => {
    expect(cinemarkTheaters(theaters)).toEqual([
      { id: '900', name: 'Cinemark Hoyts Sala Inventada' },
      { id: '901', name: 'Cinemark Hoyts Otra Sala' },
    ]);
    expect(`${CINEMARK_API}/theaters`).toBe('https://bff.cinemark.com.ar/api/cinema/theaters');
  });

  it('gives each session its calendar day and local time, with the full title of its film', () => {
    const known = cinemarkMovies(movies) ?? new Map();
    expect(known.size).toBe(2);
    const showtimes = {
      data: [
        // The times are the cinema's wall clock, written with a Z.
        {
          corporateId: '5001',
          sessionDateTime: '2026-03-02T21:15:00.000Z',
          sessionDisplayDate: '2026-03-02',
        },
        {
          corporateId: '5002',
          sessionDateTime: '2026-03-03T00:10:00.000Z',
          sessionDisplayDate: '2026-03-02',
        },
        { corporateId: '9999', sessionDateTime: '2026-03-02T20:00:00.000Z' },
        { corporateId: '5001', sessionDateTime: 'pronto' },
      ],
    };
    expect(
      cinemarkScreenings({ id: '900', name: 'Cinemark Hoyts Sala Inventada' }, showtimes, known),
    ).toEqual([
      {
        cinema: 'Cinemark Hoyts Sala Inventada',
        day: '2026-03-02',
        time: '21:15',
        title: 'MAR DE FONDO',
        year: 2026,
        link: 'https://www.cinemark.com.ar/pelicula/mar-de-fondo',
      },
      {
        cinema: 'Cinemark Hoyts Sala Inventada',
        day: '2026-03-03',
        time: '00:10',
        title: 'RUIDO BLANCO',
        year: 2025,
        link: 'https://www.cinemark.com.ar/pelicula/ruido-blanco',
      },
    ]);
  });

  it('is null for answers that are not Cinemark’s', () => {
    expect(cinemarkTheaters({})).toBeNull();
    expect(cinemarkMovies({ data: 'x' })).toBeNull();
    expect(cinemarkScreenings({ id: '1', name: 'x' }, null, new Map())).toBeNull();
  });

  it('is null when rows came and none could be read, because the format changed', () => {
    expect(
      cinemarkTheaters({ data: [{ id: 900, name: 'Sala', city: 'Ciudad de Buenos Aires' }] }),
    ).toBeNull();
    const known = cinemarkMovies(movies) ?? new Map();
    expect(
      cinemarkScreenings(
        { id: '900', name: 'x' },
        { data: [{ corporateId: '5001', startsAt: '2026-03-02T21:15:00.000Z' }] },
        known,
      ),
    ).toBeNull();
  });

  it('still counts a cinema with nothing on as read', () => {
    expect(cinemarkScreenings({ id: '900', name: 'x' }, { data: [] }, new Map())).toEqual([]);
  });
});

describe('finding a Spanish title in TMDB', () => {
  const answer = (results: unknown[]) =>
    (async () => new Response(JSON.stringify({ results }), { status: 200 })) as typeof fetch;

  it('takes the first result released within a year of the given one', async () => {
    const send = answer([
      { id: 11, release_date: '1990-01-01' },
      { id: 12, release_date: '2025-11-20' },
    ]);
    expect(await tmdbIdFor('Mar de fondo', 2026, 'token', send)).toBe('12');
  });

  it('skips a result with no release date, which could be any film of that title', async () => {
    const send = answer([
      { id: 10, release_date: '' },
      { id: 11 },
      { id: 12, release_date: '2026-03-01' },
    ]);
    expect(await tmdbIdFor('Mar de fondo', 2026, 'token', send)).toBe('12');
    expect(
      await tmdbIdFor('Mar de fondo', 2026, 'token', answer([{ id: 10, release_date: '' }])),
    ).toBeNull();
  });

  it('does not guess without a year, and asks in Argentine Spanish with the token in a header', async () => {
    let asked = '';
    let auth: string | null = null;
    const send = (async (url: string, init?: RequestInit) => {
      asked = url;
      auth = new Headers(init?.headers).get('authorization');
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    }) as typeof fetch;
    expect(await tmdbIdFor('Mar de fondo', null, 'token', send)).toBeNull();
    expect(asked).toBe('');
    expect(await tmdbIdFor('Mar de fondo', 2026, 'token', send)).toBeNull();
    expect(asked).toContain('language=es-AR');
    expect(asked).not.toContain('token');
    expect(auth).toBe('Bearer token');
  });

  it('is null when TMDB fails', async () => {
    const send = (async () => new Response('', { status: 500 })) as typeof fetch;
    expect(await tmdbIdFor('Mar de fondo', 2026, 'token', send)).toBeNull();
  });
});
