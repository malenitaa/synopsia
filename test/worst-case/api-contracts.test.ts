import { describe, expect, it, vi } from 'vitest';
import { answerCandidates } from '#adapters/catalog-api/answer.ts';
import { httpCatalog } from '#adapters/catalog-api/http-catalog.ts';
import { answerFilmCard } from '#adapters/film-api/answer.ts';
import { answerLabels } from '#adapters/labels-api/answer.ts';
import { answerCandidatePool } from '#adapters/population-api/answer.ts';
import { answerSimilar } from '#adapters/similar-api/answer.ts';
import { tmdbPosters } from '#adapters/tmdb/poster.ts';
import { buildIndex, normalizeTitle, recognizeHistory } from '#domain/film-recognition.ts';
import type { Film } from '#domain/history.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

// The browser's catalog adapter talking to the real server-side answer, with no network.
function wired(films = [catalogFilm('Q1', 'Suspiria', 1977)]) {
  const index = buildIndex(films);
  const send = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const answer = answerCandidates(index, JSON.parse(String(init?.body)));
    return Response.json(answer.body, { status: answer.status });
  });
  return { catalog: httpCatalog(send as unknown as typeof fetch), send };
}

describe('worst case · catalog lookup of a history', () => {
  it('given a history with one 301-character title among normal ones, when it is looked up, then the others are still recognized', async () => {
    // The server answers 400 for the whole batch, so one film makes the catalog "unavailable".
    const { catalog } = wired();
    const h = history([
      ['Suspiria', 3, { year: 1977 }],
      ['x'.repeat(301), 3],
    ]);
    const r = await recognizeHistory(h, catalog);
    expect(r.ok).toBe(true);
  });

  it('given a history with a film from year 0999 among normal ones, when it is looked up, then the others are still recognized', async () => {
    const { catalog } = wired();
    const h = history([
      ['Suspiria', 3, { year: 1977 }],
      ['Odd', 3, { year: 999 }],
    ]);
    expect((await recognizeHistory(h, catalog)).ok).toBe(true);
  });

  it('given 10,000 films, when they are looked up, then they go in batches the server accepts and all come back', async () => {
    const { catalog, send } = wired();
    const films: Film[] = Array.from({ length: 10_000 }, (_, i) => ({
      title: `T${i}`,
      year: 2000,
    }));
    const r = await catalog.candidates(films);
    expect(r.ok && r.value.length).toBe(10_000);
    expect(send).toHaveBeenCalledTimes(5);
  });

  it('given titles like __proto__, constructor, toString, emoji and RTL, when they are looked up, then none matches or throws', async () => {
    const { catalog } = wired([catalogFilm('Q1', 'Suspiria', 1977)]);
    const titles = [
      '__proto__',
      'constructor',
      'toString',
      'hasOwnProperty',
      '🎬',
      'مرحبا',
      '',
      ' ',
      '\u0000',
    ];
    const r = await catalog.candidates(titles.map((title) => ({ title, year: null })));
    expect(r).toEqual({ ok: true, value: titles.map(() => []) });
  });

  it('given a 2,000,000-character title, when it is normalized, then it does not take seconds', () => {
    const t = Date.now();
    normalizeTitle('é'.repeat(2_000_000));
    expect(Date.now() - t).toBeLessThan(3000);
  });

  it('given request bodies of the wrong shape, when the catalog answers, then it is 400 and never a throw', () => {
    const index = buildIndex([]);
    const bodies: unknown[] = [
      null,
      1,
      'x',
      [],
      {},
      { films: null },
      { films: {} },
      { films: [null] },
      { films: [{}] },
      { films: [{ title: 1, year: null }] },
      { films: [{ title: 'a', year: '2000' }] },
      { films: [{ title: 'a', year: 2000.5 }] },
      { films: [{ title: 'a', year: 2 ** 53 }] },
      { films: [{ title: 'a', year: 2000, rating: 5 }] },
      { films: [], rating: 5 },
      { films: Array.from({ length: 2001 }, () => ({ title: 'a', year: null })) },
    ];
    for (const b of bodies)
      expect(answerCandidates(index, b).status, JSON.stringify(b)?.slice(0, 40)).toBe(400);
  });
});

describe('worst case · ids and parameters of the other endpoints', () => {
  const badIds = [
    '',
    'q1',
    'Q',
    'Q-1',
    'Q1\n',
    'Q1 ',
    ' Q1',
    '../etc/passwd',
    'Q1/../Q2',
    'Q١٢٣',
    '__proto__',
    'constructor',
    'Q'.repeat(5000),
    '%00',
    'Q1;DROP TABLE',
  ];

  it('given ids that are not Q-numbers, when a film card or similar films are asked, then it is 400', () => {
    for (const id of badIds) {
      expect(
        answerFilmCard(
          id,
          () => undefined,
          () => undefined,
          null,
        ).status,
        id,
      ).toBe(400);
      expect(
        answerSimilar(
          id,
          { citation: '', films: {} },
          () => undefined,
          () => undefined,
        ).status,
        id,
      ).toBe(400);
    }
  });

  it('given an unknown but well-formed id, when similar films are asked with a table that has __proto__ keys, then it is 404', () => {
    const table = { citation: '', films: JSON.parse('{"__proto__": []}') };
    expect(
      answerSimilar(
        'Q999',
        table,
        () => undefined,
        () => undefined,
      ).status,
    ).toBe(404);
  });

  it('given label requests with 21 ids, bad ids or non-array, when they are answered, then it is 400; duplicates collapse', () => {
    const label = (id: string) => (id === 'Q1' ? 'Name' : undefined);
    for (const body of [
      null,
      {},
      { ids: 'Q1' },
      { ids: Array.from({ length: 21 }, () => 'Q1') },
      { ids: ['Q1', 'x'] },
      { ids: ['Q1\n'] },
      { ids: [1] },
    ]) {
      expect(answerLabels(body, label).status, JSON.stringify(body)).toBe(400);
    }
    expect(answerLabels({ ids: ['Q1', 'Q1', 'Q2'] }, label)).toEqual({
      status: 200,
      body: { names: { Q1: 'Name' } },
    });
  });

  it('given part numbers that are not whole parts, when the candidate pool is asked, then it is 400', () => {
    const reference = { popular: ['Q1'] } as never;
    const film = () => catalogFilm('Q1', 'A', 2000);
    for (const part of [Number.NaN, -1, 1.5, 1e9, Infinity, -0.5, 2 ** 53]) {
      expect(answerCandidatePool(reference, film, part).status, String(part)).toBe(400);
    }
    expect(answerCandidatePool(reference, film, 0).status).toBe(200);
  });
});

describe('worst case · TMDB answers', () => {
  const json = (body: unknown, status = 200) => Response.json(body, { status });
  const image = (type: string) =>
    new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': type } });
  const tmdb = (image_: Response, details: unknown = { poster_path: '/a.jpg', overview: 'x' }) =>
    tmdbPosters('token', (async (url: unknown) =>
      String(url).includes('/3/') ? json(details) : image_) as unknown as typeof fetch);

  it('given TMDB serves an SVG with a .jpg path, when the poster is asked, then it is not passed on from our origin', async () => {
    // An image/svg+xml answer is cached and served from our own origin: opened directly, it runs scripts.
    const r = await tmdb(image('image/svg+xml')).image('1');
    expect(r.ok).toBe(false);
  });

  it('given TMDB serves text/html, when the poster is asked, then there is no poster', async () => {
    expect((await tmdb(image('text/html')).image('1')).ok).toBe(false);
  });

  it('given poster paths with traversal, queries or other hosts, when the poster is asked, then there is no poster and no second request', async () => {
    for (const poster_path of [
      '/../x.jpg',
      '/a.jpg?x=1',
      '//evil.example/a.jpg',
      'https://evil.example/a.jpg',
      '/a.svg',
      '/a/b.jpg',
      '',
    ]) {
      const send = vi.fn(async (url: unknown) =>
        String(url).includes('/3/') ? json({ poster_path }) : image('image/jpeg'),
      );
      const r = await tmdbPosters('token', send as unknown as typeof fetch).image('1');
      expect(r.ok, poster_path).toBe(false);
      expect(send).toHaveBeenCalledTimes(1);
    }
  });

  it('given ids that are not digits, when poster, photo or synopsis are asked, then TMDB is not asked at all', async () => {
    const send = vi.fn();
    const t = tmdbPosters('token', send as unknown as typeof fetch);
    for (const id of ['', 'abc', '1/../2', '1?x', '١٢٣', '1\n', ' 1']) {
      expect((await t.image(id)).ok).toBe(false);
      expect((await t.photo(id)).ok).toBe(false);
      expect(await t.synopsis(id)).toBeNull();
    }
    expect(send).not.toHaveBeenCalled();
  });

  it('given TMDB answers 500, 429, HTML instead of JSON, or throws, when the poster is asked, then there is no poster and no throw', async () => {
    const cases = [
      async () => new Response('x', { status: 500 }),
      async () => new Response('x', { status: 429 }),
      async () => new Response('<html>', { status: 200, headers: { 'content-type': 'text/html' } }),
      async () => {
        throw new TypeError('network');
      },
    ];
    for (const send of cases) {
      const t = tmdbPosters('token', send as unknown as typeof fetch);
      expect((await t.image('1')).ok).toBe(false);
      expect(await t.synopsis('1')).toBeNull();
    }
  });

  it('given TMDB sends a synopsis that is a number, an array, a 3,000-character text or only spaces, when it is asked, then there is no synopsis', async () => {
    for (const overview of [42, ['a'], 'x'.repeat(3000), '   ', null]) {
      expect(
        await tmdb(image('image/jpeg'), { overview }).synopsis('1'),
        String(overview).slice(0, 10),
      ).toBeNull();
    }
  });

  it('given a request to TMDB, when it goes out, then it has a timeout so a TMDB that never answers cannot hang the endpoint', async () => {
    const send = vi.fn(async (url: unknown, _init?: RequestInit) =>
      String(url).includes('/3/') ? json({ poster_path: '/a.jpg' }) : image('image/jpeg'),
    );
    await tmdbPosters('token', send as unknown as typeof fetch).image('1');
    for (const call of send.mock.calls) expect(call[1]?.signal, String(call[0])).toBeDefined();
  });

  it('given an image past 5 MB that does not say its size, when the poster is asked, then it is refused without reading past the cap', async () => {
    const chunk = 1024 * 1024;
    let sent = 0;
    let cancelled = false;
    const tooLong = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          sent += chunk;
          controller.enqueue(new Uint8Array(chunk));
          if (sent === 20 * chunk) controller.close();
        },
        cancel() {
          cancelled = true;
        },
      },
      { highWaterMark: 0 },
    );
    const answer = new Response(tooLong, { headers: { 'content-type': 'image/jpeg' } });
    expect((await tmdb(answer).image('1')).ok).toBe(false);
    expect(sent).toBe(6 * chunk);
    expect(cancelled).toBe(true);
  });

  it('given images of 5 MB and of one byte more, when the poster is asked, then only the first is passed on, whole', async () => {
    const max = 5 * 1024 * 1024;
    const of = (size: number) => {
      const bytes = new Uint8Array(size).fill(7);
      return new Response(bytes, { headers: { 'content-type': 'image/jpeg' } });
    };
    const whole = await tmdb(of(max)).image('1');
    expect(whole.ok && whole.value.bytes.length).toBe(max);
    expect(whole.ok && whole.value.bytes.every((b) => b === 7)).toBe(true);
    expect((await tmdb(of(max + 1)).image('1')).ok).toBe(false);
  });

  it('given a TMDB that never answers, when the poster is asked, then it gives up at 8 seconds', async () => {
    vi.useFakeTimers();
    // The timer behind AbortSignal.timeout is not one the fake clock can move.
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), ms);
      return controller.signal;
    });
    try {
      const never = (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        });
      let answer: { ok: boolean } | undefined;
      tmdbPosters('token', never as unknown as typeof fetch)
        .image('1')
        .then((r) => {
          answer = r;
        });
      await vi.advanceTimersByTimeAsync(7_999);
      expect(answer).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      expect(answer?.ok).toBe(false);
    } finally {
      timeout.mockRestore();
      vi.useRealTimers();
    }
  });
});
