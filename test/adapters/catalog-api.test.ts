import { describe, expect, it } from 'vitest';
import { answerCandidates } from '#adapters/catalog-api/answer.ts';
import { httpCatalog } from '#adapters/catalog-api/http-catalog.ts';
import {
  MAX_FILMS_PER_REQUEST,
  readRequest,
  readResponse,
} from '#adapters/catalog-api/protocol.ts';
import { buildIndex } from '#domain/film-recognition.ts';
import type { Film } from '#domain/history.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const KNOWN = catalogFilm('Q1', 'Known', 2000, { directors: ['Q9'] });
const INDEX = buildIndex([KNOWN]);
const film = (title: string, year: number | null = 2000): Film => ({ title, year });

describe('catalog request', () => {
  it('accepts films with a title and a year, or no year', () => {
    expect(readRequest({ films: [film('Known'), film('No year', null)] })).toEqual([
      film('Known'),
      film('No year', null),
    ]);
    expect(readRequest({ films: [] })).toEqual([]);
  });

  it('rejects anything that is not exactly that', () => {
    const bad: unknown[] = [
      null,
      'films',
      [],
      {},
      { films: 'Known' },
      { films: [null] },
      { films: [{ title: 'Known' }] },
      { films: [{ title: 42, year: 2000 }] },
      { films: [{ title: 'Known', year: '2000' }] },
      { films: [{ title: 'Known', year: 20000 }] },
      { films: [{ title: 'Known', year: 1999.5 }] },
      { films: [{ title: 'x'.repeat(301), year: 2000 }] },
      { films: Array.from({ length: MAX_FILMS_PER_REQUEST + 1 }, () => film('Known')) },
    ];
    for (const body of bad)
      expect(readRequest(body), JSON.stringify(body)?.slice(0, 60)).toBeNull();
  });
});

describe('catalog answer', () => {
  it('answers the candidates of each film, in the order asked', () => {
    expect(answerCandidates(INDEX, { films: [film('Unknown'), film('Known')] })).toEqual({
      status: 200,
      body: { candidates: [[], [KNOWN]] },
    });
  });

  it('says the catalog is not there when it could not be loaded', () => {
    expect(answerCandidates(null, { films: [film('Known')] })).toEqual({
      status: 503,
      body: { error: 'catalog-unavailable' },
    });
  });

  it('rejects a request it cannot read, even when the catalog is not there', () => {
    expect(answerCandidates(null, { films: 'nope' }).status).toBe(400);
  });
});

describe('catalog response', () => {
  it('accepts one list of catalog films per film asked', () => {
    expect(readResponse({ candidates: [[KNOWN], []] }, 2)).toEqual([[KNOWN], []]);
  });

  it('rejects an answer with another length or another shape', () => {
    expect(readResponse({ candidates: [[KNOWN]] }, 2)).toBeNull();
    expect(readResponse({ candidates: [[{ id: 'Q1' }]] }, 1)).toBeNull();
    expect(readResponse({ candidates: [[{ ...KNOWN, directors: [7] }]] }, 1)).toBeNull();
    expect(readResponse('<html>', 1)).toBeNull();
  });
});

describe('catalog over HTTP', () => {
  const server = (index: typeof INDEX | null, seen: unknown[] = []) =>
    (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      seen.push(body);
      const answer = answerCandidates(index, body);
      return Response.json(answer.body, { status: answer.status });
    }) as typeof fetch;

  it('asks the server and gets the candidates back', async () => {
    const r = await httpCatalog(server(INDEX)).candidates([film('Known'), film('Unknown')]);
    expect(r).toEqual({ ok: true, value: [[KNOWN], []] });
  });

  it('sends only titles and years', async () => {
    const seen: unknown[] = [];
    const asked = [{ title: 'Known', year: 2000, rating: 5, liked: true, rewatches: 2 }];
    await httpCatalog(server(INDEX, seen)).candidates(asked);
    expect(seen).toEqual([{ films: [{ title: 'Known', year: 2000 }] }]);
  });

  it('sends the IMDb id of a film that has one, and drops one that is not an id', async () => {
    const seen: unknown[] = [];
    const asked = [
      { title: 'Known', year: 2000, imdbId: 'tt9000001', rating: 8 },
      { title: 'Known', year: 2000, imdbId: 'not an id' },
    ];
    const r = await httpCatalog(server(INDEX, seen)).candidates(asked);
    expect(seen).toEqual([
      {
        films: [
          { title: 'Known', year: 2000, imdbId: 'tt9000001' },
          { title: 'Known', year: 2000 },
        ],
      },
    ]);
    expect(r).toEqual({ ok: true, value: [[KNOWN], [KNOWN]] });
  });

  it('splits a long list in several requests and keeps the order', async () => {
    const seen: { films: Film[] }[] = [];
    const asked = Array.from({ length: MAX_FILMS_PER_REQUEST + 3 }, (_, i) =>
      film(i === MAX_FILMS_PER_REQUEST + 1 ? 'Known' : `Film ${i}`),
    );
    const r = await httpCatalog(server(INDEX, seen)).candidates(asked);
    expect(seen.map((s) => s.films.length)).toEqual([MAX_FILMS_PER_REQUEST, 3]);
    expect(r.ok && r.value.length).toBe(asked.length);
    expect(r.ok && r.value[MAX_FILMS_PER_REQUEST + 1]).toEqual([KNOWN]);
  });

  it('asks nothing when there are no films', async () => {
    const seen: unknown[] = [];
    expect(await httpCatalog(server(INDEX, seen)).candidates([])).toEqual({ ok: true, value: [] });
    expect(seen).toEqual([]);
  });

  it('says the catalog is unavailable when the server has none, fails or answers nonsense', async () => {
    const unavailable = { ok: false, error: { kind: 'catalog-unavailable' } };
    expect(await httpCatalog(server(null)).candidates([film('Known')])).toEqual(unavailable);
    const down = (async () => {
      throw new TypeError('network down');
    }) as typeof fetch;
    expect(await httpCatalog(down).candidates([film('Known')])).toEqual(unavailable);
    const nonsense = (async () => new Response('<html>oops</html>')) as typeof fetch;
    expect(await httpCatalog(nonsense).candidates([film('Known')])).toEqual(unavailable);
  });
});
