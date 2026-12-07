import { describe, expect, it } from 'vitest';
import { answerFilmsPage } from '#adapters/letterboxd-public/answer.ts';
import { httpLetterboxdPages } from '#adapters/letterboxd-public/http-pages.ts';
import { fetchFilmsPage } from '#adapters/letterboxd-public/http-profile.ts';
import { type ParsedFilmsPage, parseFilmsPage } from '#adapters/letterboxd-public/parse-films.ts';
import { FILMS_PAGE_PATH, readPageResponse } from '#adapters/letterboxd-public/protocol.ts';
import { rateLimit } from '#adapters/letterboxd-public/rate-limit.ts';
import { readLetterboxdProfile } from '#adapters/letterboxd-public/read-profile.ts';

// Synthetic markup, the shape a Letterboxd /films page has: one <li> per film, with the slug,
// the name as "Title (Year)", the rating as a "rated-N" class, N from 1 to 10 (half stars), and
// a like as a span with the "icon-liked" class next to the rating.
const film = (slug: string, name: string, rated: number | null, liked = false) =>
  `<li class="poster-container">
    <div class="film-poster" data-item-slug="${slug}" data-item-name="${name}"></div>
    <p class="poster-viewingdata">${rated === null ? '' : `<span class="rating -green rated-${rated}">stars</span>`}${liked ? ' <span class="like liked-micro has-icon icon-liked icon-16"><span class="icon"></span></span>' : ''}</p>
  </li>`;

const html = (user: string, films: string[], lastPage = 1) =>
  `<!doctype html><html><body><ul class="poster-list">${films.join('')}</ul>${
    lastPage > 1
      ? `<div class="paginate-pages"><ul>${Array.from({ length: lastPage - 1 }, (_, i) => `<li><a href="/${user}/films/page/${i + 2}/">${i + 2}</a></li>`).join('')}</ul></div>`
      : ''
  }</body></html>`;

describe('parsing one Letterboxd /films page', () => {
  it('pulls the title, the year and the rating of each film, and how many pages there are', () => {
    const parsed = parseFilmsPage(
      html(
        'someone',
        [
          film('a-2020', 'A Film (2020)', 8),
          film('b-1999', 'No Rating (1999)', null),
          film('y', 'Yearless', 10),
        ],
        3,
      ),
    );
    expect(parsed.lastPage).toBe(3);
    expect(parsed.films).toEqual([
      { title: 'A Film', year: 2020, rating: 4, liked: false },
      { title: 'No Rating', year: 1999, rating: null, liked: false },
      { title: 'Yearless', year: null, rating: 5, liked: false },
    ]);
  });

  it('takes the like of each film, rated or not, and never the like of the next one', () => {
    const parsed = parseFilmsPage(
      html('someone', [
        film('a', 'Loved (2020)', 10, true),
        film('b', 'Only Rated (2019)', 8),
        film('c', 'Liked Without Stars (2018)', null, true),
        film('d', 'Neither (2017)', null),
      ]),
    );
    expect(parsed.films.map((f) => [f.title, f.rating, f.liked])).toEqual([
      ['Loved', 5, true],
      ['Only Rated', 4, false],
      ['Liked Without Stars', null, true],
      ['Neither', null, false],
    ]);
  });

  it('given a profile with liked films, when it is read whole, then the history keeps the likes', async () => {
    const pages = [
      parseFilmsPage(
        html('someone', [film('a', 'Loved (2020)', 10, true), film('b', 'Seen (2019)', 6)], 2),
      ),
      parseFilmsPage(html('someone', [film('c', 'Liked Too (2018)', null, true)], 2)),
    ];
    const read = await readLetterboxdProfile('someone', async (_user, n) => {
      const found = pages[n - 1];
      return found ? { ok: true, value: found } : { ok: false, error: 'not-found' };
    });
    expect(read.ok && read.value.watched.map((w) => [w.title, w.liked])).toEqual([
      ['Loved', true],
      ['Seen', false],
      ['Liked Too', true],
    ]);
  });

  it('reads the ampersand and the brackets of a title as they are', () => {
    expect(parseFilmsPage(html('s', [film('x', 'Fire &amp; Ice (1983)', 7)])).films[0]).toEqual({
      title: 'Fire & Ice',
      year: 1983,
      rating: 3.5,
      liked: false,
    });
  });

  it('has one page with no pager, and no films from a page with none', () => {
    expect(parseFilmsPage(html('s', [film('x', 'X (2000)', 6)])).lastPage).toBe(1);
    expect(parseFilmsPage('<html><body><p>No films.</p></body></html>').films).toEqual([]);
  });
});

const page = (films: ParsedFilmsPage['films'], lastPage = 1): ParsedFilmsPage => ({
  films,
  lastPage,
});
const movie = (title: string, rating: number | null) => ({
  title,
  year: 2000,
  rating,
  liked: false,
});

describe('reading a whole Letterboxd profile, a page at a time', () => {
  const twoPages: Record<string, ParsedFilmsPage[]> = {
    cinephile: [page([movie('A', 5), movie('B', 1)], 2), page([movie('C', 4)], 2)],
  };
  const getPage =
    (profiles: Record<string, ParsedFilmsPage[]>, broken = new Set<string>()) =>
    async (user: string, n: number) => {
      if (broken.has(user)) return { ok: false, error: 'unreachable' } as const;
      const pages = profiles[user];
      if (!pages) return { ok: false, error: 'not-found' } as const;
      return { ok: true, value: pages[n - 1] ?? page([]) } as const;
    };

  it('brings every page together into a history on the Letterboxd scale, with no likes or rewatches', async () => {
    const r = await readLetterboxdProfile('cinephile', getPage(twoPages));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.source).toBe('letterboxd');
    expect(r.value.scale).toEqual({ min: 0.5, max: 5, step: 0.5 });
    expect(r.value.watched.map((w) => [w.title, w.rating])).toEqual([
      ['A', 5],
      ['B', 1],
      ['C', 4],
    ]);
    expect(r.value.watched.every((w) => !w.liked && w.rewatches === 0)).toBe(true);
    expect(r.value.watchlist).toEqual([]);
  });

  it('refuses a username that is not a Letterboxd username, before any page is asked for', async () => {
    const asked: string[] = [];
    const spy = async (u: string, n: number) => {
      asked.push(u);
      return getPage(twoPages)(u, n);
    };
    for (const bad of ['', 'has space', 'a/b', 'x?y', 'a'.repeat(40)]) {
      expect((await readLetterboxdProfile(bad, spy)).ok, bad).toBe(false);
    }
    expect(asked).toEqual([]);
  });

  it('says when there is no such user, when it cannot be reached, and when there are no films', async () => {
    expect(await readLetterboxdProfile('ghost', getPage(twoPages))).toEqual({
      ok: false,
      error: { kind: 'no-such-profile' },
    });
    expect(
      await readLetterboxdProfile('cinephile', getPage(twoPages, new Set(['cinephile']))),
    ).toEqual({
      ok: false,
      error: { kind: 'profile-unreadable' },
    });
    expect(await readLetterboxdProfile('empty', getPage({ empty: [page([])] }))).toEqual({
      ok: false,
      error: { kind: 'no-films' },
    });
  });

  it('reads at most a set number of pages, so one read cannot go on forever', async () => {
    const many = Array.from({ length: 40 }, (_, i) => page([movie(`F${i}`, 6)], 40));
    const r = await readLetterboxdProfile('big', getPage({ big: many }), 15);
    expect(r.ok && r.value.watched).toHaveLength(15);
  });
});

describe('fetching one page from Letterboxd, server side', () => {
  const send = (status: number, body: string): typeof fetch =>
    (async () => new Response(body, { status })) as typeof fetch;

  it('parses a page it gets, and asks for the right url with an honest user-agent', async () => {
    const asked: { url: string; ua: string | null }[] = [];
    const recording: typeof fetch = async (url, init) => {
      asked.push({ url: String(url), ua: new Headers(init?.headers).get('user-agent') });
      return new Response(html('s', [film('x', 'X (2001)', 8)]));
    };
    const r = await fetchFilmsPage('someone', 2, recording);
    expect(r.ok && r.value.films).toEqual([{ title: 'X', year: 2001, rating: 4, liked: false }]);
    expect(asked[0]?.url).toBe('https://letterboxd.com/someone/films/page/2/');
    expect(asked[0]?.ua).toContain('synopsia');
    // Page 1 has the plain films url.
    await fetchFilmsPage('someone', 1, recording);
    expect(asked[1]?.url).toBe('https://letterboxd.com/someone/films/');
  });

  it('says not-found on a 404 and unreachable on anything else it cannot read', async () => {
    expect(await fetchFilmsPage('x', 1, send(404, 'nope'))).toEqual({
      ok: false,
      error: 'not-found',
    });
    expect(await fetchFilmsPage('x', 1, send(403, 'blocked'))).toEqual({
      ok: false,
      error: 'unreachable',
    });
    const throws: typeof fetch = async () => {
      throw new Error('timeout');
    };
    expect(await fetchFilmsPage('x', 1, throws)).toEqual({ ok: false, error: 'unreachable' });
  });
});

describe('the page over HTTP, as the browser sees it', () => {
  const body = { films: [{ title: 'A', year: 2000, rating: 5, liked: false }], lastPage: 3 };

  it('reads a page back and rejects an answer that is not one', () => {
    expect(readPageResponse(body)).toEqual(body);
    expect(
      readPageResponse({
        films: [{ title: 'A', year: 2000, rating: 6, liked: false }],
        lastPage: 1,
      }),
    ).toBeNull();
    expect(readPageResponse({ films: [{ year: 2000, rating: 5 }], lastPage: 1 })).toBeNull();
    // A film that does not say whether it was liked is not a film of ours.
    expect(
      readPageResponse({ films: [{ title: 'A', year: 2000, rating: 5 }], lastPage: 1 }),
    ).toBeNull();
    expect(readPageResponse({ films: [], lastPage: 0 })).toBeNull();
    expect(readPageResponse(null)).toBeNull();
  });

  it('asks our own endpoint with the username and page in the body, and maps a 404 and a bad answer', async () => {
    const asked: { url: string; method: string | undefined; body: unknown }[] = [];
    const ok: typeof fetch = async (url, init) => {
      asked.push({ url: String(url), method: init?.method, body: JSON.parse(String(init?.body)) });
      return Response.json(body);
    };
    const r = await httpLetterboxdPages(ok)('some_one', 2);
    expect(r.ok && r.value.lastPage).toBe(3);
    // The username stays out of the address, so it stays out of the host's request logs.
    expect(asked[0]).toEqual({
      url: FILMS_PAGE_PATH,
      method: 'POST',
      body: { username: 'some_one', page: 2 },
    });
    expect(asked[0]?.url).not.toContain('some_one');

    const missing: typeof fetch = async () => new Response('', { status: 404 });
    expect(await httpLetterboxdPages(missing)('x', 1)).toEqual({ ok: false, error: 'not-found' });
    const garbage: typeof fetch = async () => Response.json({ films: 'no' });
    expect((await httpLetterboxdPages(garbage)('x', 1)).ok).toBe(false);
  });
});

describe('answering a request for one page, server side', () => {
  const page: ParsedFilmsPage = {
    films: [{ title: 'A', year: 2000, rating: 5, liked: false }],
    lastPage: 1,
  };
  const always = () => true;

  it('reads the page asked for and says when there is no such user', async () => {
    const asked: [string, number][] = [];
    const fetchPage = async (user: string, n: number) => {
      asked.push([user, n]);
      return { ok: true as const, value: page };
    };
    expect(await answerFilmsPage({ username: 'some_one', page: 2 }, always, fetchPage)).toEqual({
      status: 200,
      body: page,
    });
    expect(asked).toEqual([['some_one', 2]]);
    const missing = async () => ({ ok: false as const, error: 'not-found' as const });
    expect((await answerFilmsPage({ username: 'x', page: 1 }, always, missing)).status).toBe(404);
    const down = async () => ({ ok: false as const, error: 'unreachable' as const });
    expect((await answerFilmsPage({ username: 'x', page: 1 }, always, down)).status).toBe(502);
  });

  it('refuses a request that is not one username and one page, without asking Letterboxd', async () => {
    let asked = 0;
    const fetchPage = async () => {
      asked += 1;
      return { ok: true as const, value: page };
    };
    for (const body of [
      null,
      'some_one',
      [],
      { username: 'some_one' },
      { username: 'some one', page: 1 },
      { username: '../settings', page: 1 },
      { username: 'some_one', page: '1' },
      { username: 'some_one', page: 1.5 },
      { username: 'some_one', page: 0 },
      { username: 'some_one', page: 21 },
      { username: 'some_one', page: 1, extra: true },
    ]) {
      expect((await answerFilmsPage(body, always, fetchPage)).status, JSON.stringify(body)).toBe(
        400,
      );
    }
    expect(asked).toBe(0);
  });

  it('answers 429 without asking Letterboxd when the caller has asked for too many pages', async () => {
    let asked = 0;
    const fetchPage = async () => {
      asked += 1;
      return { ok: true as const, value: page };
    };
    const answer = await answerFilmsPage({ username: 'x', page: 1 }, () => false, fetchPage);
    expect(answer).toEqual({ status: 429, body: { error: 'too-many-requests' } });
    expect(asked).toBe(0);
  });
});

describe('the limit on pages read per caller', () => {
  it('lets each caller read a set number of pages in a window, and then lets them read again', () => {
    let now = 0;
    const take = rateLimit(3, 1000, () => now);
    expect([take('a'), take('a'), take('a'), take('a')]).toEqual([true, true, true, false]);
    // Another caller has a limit of their own.
    expect(take('b')).toBe(true);
    now = 999;
    expect(take('a')).toBe(false);
    now = 1000;
    expect(take('a')).toBe(true);
  });
});
