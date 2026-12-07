import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerShowtimes } from '#adapters/showtimes-api/answer.ts';
import { httpShowtimes } from '#adapters/showtimes-api/http-showtimes.ts';
import { billboardFrom } from '#adapters/sitedigo/billboard.ts';
import { fetchSitedigo, SITEDIGO_URL } from '#adapters/sitedigo/read.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex } from '#domain/film-recognition.ts';
import { en } from '#ui/i18n/en.ts';

const catalog = buildIndex(
  JSON.parse(readFileSync('test/fixtures/catalog/films.json', 'utf8')) as CatalogFilm[],
);
const fixture = readFileSync('test/fixtures/showtimes/sitedigo.json', 'utf8');
const answering =
  (response: () => Response) =>
  async (url: string | URL | Request): Promise<Response> => {
    expect(String(url)).toBe(SITEDIGO_URL);
    return response();
  };

describe('AC-37 · showtimes', () => {
  it('given the showtimes source, when it is read, then each screening has film, cinema, day and time', async () => {
    const source = await fetchSitedigo(
      answering(() => new Response(fixture, { headers: { 'content-type': 'application/json' } })),
    );
    const billboard = billboardFrom(source, catalog, '2026-12-07');
    expect(billboard?.films.map((f) => f.title)).toEqual([
      'A Film Nobody Catalogued',
      'The Lighthouse of the South',
      'Undertow',
      'White Noise Again',
    ]);
    for (const film of billboard?.films ?? []) {
      expect(film.screenings.length).toBeGreaterThan(0);
      for (const s of film.screenings) {
        expect(s.cinema).not.toBe('');
        expect(s.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(s.time).toMatch(/^\d{2}:\d{2}$/);
      }
    }
    expect(billboard?.films.find((f) => f.title === 'Undertow')?.screenings).toEqual([
      { cinema: 'Sala Uno', day: '2026-12-07', time: '15:00' },
      { cinema: 'Sala Uno', day: '2026-12-07', time: '18:30' },
      { cinema: 'Cine del Puerto', day: '2026-12-08', time: '21:00' },
    ]);

    // The browser reads back, through its port, what the server answered.
    const answer = answerShowtimes(billboard);
    expect(answer.status).toBe(200);
    const read = await httpShowtimes(async () => Response.json(answer.body)).read();
    expect(read).toEqual({ ok: true, value: billboard });
  });

  it('given the source fails, when it is read, then the error offers choosing among individual films', async () => {
    const failures: (() => Response)[] = [
      () => {
        throw new TypeError('fetch failed');
      },
      // A challenge page instead of the data: the read fails, it is not dodged.
      () =>
        new Response('<html>Just a moment…</html>', {
          status: 403,
          headers: { 'content-type': 'text/html' },
        }),
      () => new Response('not json', { headers: { 'content-type': 'application/json' } }),
      () => Response.json({ screenings: 'none' }),
    ];
    for (const failure of failures) {
      const source = await fetchSitedigo(answering(failure));
      const answer = answerShowtimes(billboardFrom(source, catalog, '2026-12-07'));
      expect(answer).toEqual({ status: 503, body: { error: 'showtimes-unavailable' } });
    }

    const read = await httpShowtimes(async () =>
      Response.json({ error: 'showtimes-unavailable' }, { status: 503 }),
    ).read();
    expect(read).toEqual({ ok: false, error: { kind: 'showtimes-unavailable' } });
    expect(en.showtimes.unavailable).toContain('could not read the showtimes');
    expect(en.showtimes.pickAmongFilms).toContain('pick among single films');
  });
});
