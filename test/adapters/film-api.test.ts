import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerFilmCard } from '#adapters/film-api/answer.ts';
import { httpFilmCards } from '#adapters/film-api/http-film.ts';
import { filmCardPath, photoPath, posterPath, readFilmCard } from '#adapters/film-api/protocol.ts';
import type { CatalogFilm } from '#domain/catalog.ts';

const labels: Record<string, string> = JSON.parse(
  readFileSync('test/fixtures/catalog/labels.json', 'utf8'),
);
const films: CatalogFilm[] = JSON.parse(readFileSync('test/fixtures/catalog/films.json', 'utf8'));
const catalog = new Map(films.map((f) => [f.id, f]));
const answer = (id: string, synopsis: string | null = null) =>
  answerFilmCard(
    id,
    (x) => catalog.get(x),
    (x) => labels[x],
    synopsis,
  );

describe('the card of a film over HTTP', () => {
  it('answers its title, its year and its directors by name', () => {
    const ok = answer('Q900001');
    expect(ok).toEqual({
      status: 200,
      body: {
        id: 'Q900001',
        title: 'The Lighthouse of the South',
        year: 2019,
        directors: ['Ana Directora'],
        synopsis: null,
      },
    });
    expect(answer('Q900001', 'A keeper and a storm.')).toMatchObject({
      body: { synopsis: 'A keeper and a storm.' },
    });
  });

  it('leaves out a director with no name instead of showing an id', () => {
    const ok = answer('Q900003');
    expect(ok.status).toBe(200);
    if (ok.status === 200) expect(ok.body.directors).toEqual([]);
  });

  it('says why it cannot answer: a wrong id or a film it does not know', () => {
    expect(answer('not-an-id')).toEqual({ status: 400, body: { error: 'invalid-request' } });
    expect(answer('Q1')).toEqual({ status: 404, body: { error: 'unknown-film' } });
  });

  it('asks for one film by its id only, and reads back only a well formed card', async () => {
    expect(filmCardPath('Q900001')).toBe('/api/films/Q900001');
    expect(posterPath('Q900001')).toBe('/api/films/Q900001/poster');
    expect(photoPath('Q910001')).toBe('/api/people/Q910001/photo');
    expect(
      readFilmCard({ id: 'Q1', title: 'A', year: null, directors: ['B'], synopsis: 'C' }),
    ).toEqual({ id: 'Q1', title: 'A', year: null, directors: ['B'], synopsis: 'C' });
    expect(
      readFilmCard({ id: 'Q1', title: 'A', year: null, directors: [], synopsis: 3 }),
    ).toBeNull();
    expect(readFilmCard({ id: 'Q1', title: 'A', year: '2019', directors: [] })).toBeNull();
    expect(readFilmCard({ id: 'Q1', title: 'A', year: 2019, directors: [3] })).toBeNull();

    const asked: string[] = [];
    const send = (async (url: string) => {
      asked.push(url);
      return Response.json(answer('Q900001').body);
    }) as typeof fetch;
    expect(await httpFilmCards(send).load('Q900001')).toMatchObject({
      ok: true,
      value: { directors: ['Ana Directora'] },
    });
    expect(asked).toEqual(['/api/films/Q900001']);

    const down = (async () => new Response('', { status: 503 })) as typeof fetch;
    expect(await httpFilmCards(down).load('Q900001')).toEqual({
      ok: false,
      error: { kind: 'film-unavailable' },
    });
  });
});
