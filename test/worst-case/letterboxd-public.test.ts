import { describe, expect, it, vi } from 'vitest';
import { answerFilmsPage } from '#adapters/letterboxd-public/answer.ts';
import { fetchFilmsPage, MAX_PAGE_BYTES } from '#adapters/letterboxd-public/http-profile.ts';
import { parseFilmsPage } from '#adapters/letterboxd-public/parse-films.ts';
import { readPageResponse } from '#adapters/letterboxd-public/protocol.ts';
import { pageLimit, rateLimit } from '#adapters/letterboxd-public/rate-limit.ts';
import { MAX_PAGES, readLetterboxdProfile } from '#adapters/letterboxd-public/read-profile.ts';

const film = (name: string, rated: number | null) =>
  `<li><div data-item-slug="x" data-item-name="${name}"></div>${
    rated === null ? '' : `<span class="rating rated-${rated}">stars</span>`
  }</li>`;
const page = (films: string[], tail = '') =>
  `<html><body><ul>${films.join('')}</ul>${tail}</body></html>`;

describe('worst case · parsing a Letterboxd /films page', () => {
  it('given one film with a rating class out of range among normal films, when the page is parsed and checked as the browser checks it, then the other films survive', () => {
    // rated-11 becomes 5.5 stars and rated-0 becomes 0: readPageResponse then rejects the whole page,
    // and the person is told the profile is unreadable because of one span.
    for (const odd of [11, 0, 99]) {
      const parsed = parseFilmsPage(
        page([film('A (2001)', 8), film('B (2002)', odd), film('C (2003)', 6)]),
      );
      expect(readPageResponse(parsed), `rated-${odd}`).not.toBeNull();
    }
  });

  it('given a film called "Something (0000)", when the page is parsed and checked, then the page is not rejected', () => {
    const parsed = parseFilmsPage(page([film('A (2001)', 8), film('Odd (0000)', 6)]));
    expect(readPageResponse(parsed)).not.toBeNull();
  });

  it('given the last film is not rated and the footer has a rated-N element from another section, when the page is parsed, then that film has no rating', () => {
    const footer =
      '<section class="popular-reviews"><span class="rating rated-10">stars</span></section>';
    const parsed = parseFilmsPage(
      page([film('A (2001)', 8), film('Unrated (2002)', null)], footer),
    );
    expect(parsed.films[1]?.rating).toBeNull();
  });

  it('given a title with a numeric entity beyond Unicode, when the page is parsed, then it does not throw', () => {
    expect(() => parseFilmsPage(page([film('Bad &#99999999999; (2001)', 8)]))).not.toThrow();
  });

  it('given a title with a hexadecimal entity for an emoji, when the page is parsed, then the emoji is read', () => {
    expect(parseFilmsPage(page([film('Clap &#x1F3AC; (2001)', 8)])).films[0]?.title).toBe(
      'Clap 🎬',
    );
  });

  it('given an escaped entity like &#38;lt; in a title, when the page is parsed, then it reads the text "&lt;" and not "<"', () => {
    // Decoding twice turns data into markup-looking text.
    expect(parseFilmsPage(page([film('A &#38;lt; B (2001)', 8)])).films[0]?.title).toBe('A &lt; B');
  });

  it('given a page of 10,000 films with RTL, emoji and a 20,000-character title, when it is parsed, then it is quick and keeps them', () => {
    const films = Array.from({ length: 10_000 }, (_, i) => film(`مرحبا 🎬 ${i} (2000)`, 6));
    films.push(film(`${'x '.repeat(10_000)}(2001`, 6));
    const t = Date.now();
    const parsed = parseFilmsPage(page(films));
    expect(parsed.films).toHaveLength(10_001);
    expect(Date.now() - t).toBeLessThan(2000);
  });

  it('given a page that says it is a challenge or an empty HTML shell, when it is parsed, then there are no films and no throw', () => {
    expect(parseFilmsPage('<html>Just a moment...</html>')).toEqual({ films: [], lastPage: 1 });
    expect(parseFilmsPage('')).toEqual({ films: [], lastPage: 1 });
  });

  it('given a page of 100,000 films whose list items never close, when it is parsed, then its time does not grow with the square of its size', () => {
    const html = Array.from({ length: 100_000 }, () => '<i data-item-name="A (2001)">').join('');
    const started = performance.now();
    expect(parseFilmsPage(html).films).toHaveLength(100_000);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe('worst case · reading a Letterboxd page from outside', () => {
  const ok = (html: string) => new Response(html, { status: 200 });
  const movedTo = (location: string) => new Response(null, { status: 302, headers: { location } });

  it('given Letterboxd answers 500, 429, 403 or a redirect loop error, when a page is fetched, then the profile is unreachable', async () => {
    for (const status of [500, 429, 403, 503]) {
      const r = await fetchFilmsPage('someone', 1, async () => new Response('x', { status }));
      expect(r, String(status)).toEqual({ ok: false, error: 'unreachable' });
    }
    const boom = await fetchFilmsPage('someone', 1, async () => {
      throw new TypeError('fetch failed');
    });
    expect(boom).toEqual({ ok: false, error: 'unreachable' });
  });

  it('given the answer comes from another host after a redirect, when a page is fetched, then it is not read as a profile', async () => {
    const send = vi.fn(async (url: string) =>
      url.startsWith('https://letterboxd.com/')
        ? movedTo('https://evil.example/films/')
        : ok(page([film('Planted (2001)', 8)])),
    );
    const r = await fetchFilmsPage('someone', 1, send as unknown as typeof fetch);
    expect(r.ok).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('given a request is sent, when it goes out, then it has a timeout', async () => {
    let init: RequestInit | undefined;
    const send = async (_url: string | URL | Request, given?: RequestInit) => {
      init = given;
      return ok(page([film('A (2001)', 8)]));
    };
    await fetchFilmsPage('someone', 1, send as typeof fetch);
    expect(init?.signal).toBeDefined();
  });

  it('given a page past the size cap, when it is fetched, then it is refused without being read whole', async () => {
    const chunk = new Uint8Array(1024 * 1024).fill(32);
    const whole = 50;
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent === whole) return controller.close();
        sent += 1;
        controller.enqueue(chunk);
      },
    });
    const r = await fetchFilmsPage('someone', 1, async () => new Response(body));
    expect(r).toEqual({ ok: false, error: 'unreachable' });
    // One more may wait in the stream, asked for ahead of the read.
    expect(sent * chunk.length).toBeLessThanOrEqual(MAX_PAGE_BYTES + 2 * chunk.length);
  });

  // The expectation was that redirects are refused outright. Letterboxd can redirect within its
  // own site (a renamed profile, a trailing slash), so following is right; what matters is that
  // an answer from another host is not read, which the test above checks.
  it('given a redirect that stays on letterboxd.com, when a page is fetched, then it is read', async () => {
    const send = async (url: string) =>
      url.includes('/renamed/') ? ok(page([film('A (2001)', 8)])) : movedTo('/renamed/films/');
    const r = await fetchFilmsPage('someone', 1, send as typeof fetch);
    expect(r.ok && r.value.films.map((f) => f.title)).toEqual(['A']);
  });
});

describe('worst case · the endpoint contract', () => {
  const never = async () => {
    throw new Error('must not be fetched');
  };

  it('given bodies that are not exactly {username, page}, when they are answered, then it is 400 and nothing is fetched or counted', async () => {
    const take = vi.fn(() => true);
    const bodies: unknown[] = [
      null,
      'x',
      42,
      [],
      {},
      { username: 'a' },
      { username: 'a', page: 1, extra: 1 },
      { username: '', page: 1 },
      { username: 'a'.repeat(31), page: 1 },
      { username: '../etc/passwd', page: 1 },
      { username: 'a/b', page: 1 },
      { username: 'bob\n', page: 1 },
      { username: 'bób', page: 1 },
      { username: 'a b', page: 1 },
      { username: 'a', page: 0 },
      { username: 'a', page: -1 },
      { username: 'a', page: MAX_PAGES + 1 },
      { username: 'a', page: 1.5 },
      { username: 'a', page: '1' },
      { username: 'a', page: 2 ** 53 },
      { username: { toString: () => 'a' }, page: 1 },
      JSON.parse('{"username":"a","page":1,"__proto__":{}}'),
    ];
    for (const body of bodies) {
      const r = await answerFilmsPage(body, take, never);
      expect(r.status, JSON.stringify(body)).toBe(400);
    }
    expect(take).not.toHaveBeenCalled();
  });

  it('given a caller over the limit, when they ask, then it is 429 and Letterboxd is not asked', async () => {
    const take = rateLimit(2, 1000, () => 0);
    const fetchPage = vi.fn(async () => ({ ok: true as const, value: { films: [], lastPage: 1 } }));
    const answers = [];
    for (let i = 0; i < 4; i++)
      answers.push(
        (await answerFilmsPage({ username: 'a', page: 1 }, () => take('1.1.1.1'), fetchPage))
          .status,
      );
    expect(answers).toEqual([200, 200, 429, 429]);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it('given a caller who changes address on every page, when they ask, then the limit for everyone cuts them', () => {
    let t = 0;
    const take = pageLimit({ perCaller: 2, inAll: 3, windowMs: 1000 }, () => t);
    const asked = ['1.1.1.1', '1.1.1.2', '1.1.1.3', '1.1.1.4', '1.1.1.5'].map(take);
    expect(asked).toEqual([true, true, true, false, false]);
    t = 1000;
    expect(take('1.1.1.6')).toBe(true);
  });

  it('given a caller over their own limit, when they keep asking, then they use up nothing of the limit for everyone', () => {
    const take = pageLimit({ perCaller: 1, inAll: 2, windowMs: 1000 }, () => 0);
    expect(Array.from({ length: 5 }, () => take('1.1.1.1'))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(take('1.1.1.2')).toBe(true);
  });

  it('given the clock goes back, when a caller asks, then the limit still holds', () => {
    let t = 1000;
    const take = rateLimit(1, 1000, () => t);
    expect(take('a')).toBe(true);
    t = 0;
    expect(take('a')).toBe(false);
  });
});

describe('worst case · reading a whole profile', () => {
  const films = (n: number, from = 0) =>
    Array.from({ length: n }, (_, i) => ({
      title: `F${from + i}`,
      year: 2000,
      rating: 3,
      liked: false,
    }));

  it('given the profile shifts between pages and page 2 repeats the last film of page 1, when it is read, then the film is in the history once', async () => {
    const r = await readLetterboxdProfile('a', async (_, p) => ({
      ok: true,
      value: { films: p === 1 ? films(3) : films(3, 2), lastPage: 2 },
    }));
    expect(r.ok && r.value.watched.map((w) => w.title)).toEqual(['F0', 'F1', 'F2', 'F3', 'F4']);
  });

  it('given a hostile lastPage of a billion, when the profile is read, then no more than MAX_PAGES pages are asked', async () => {
    const getPage = vi.fn(async () => ({
      ok: true as const,
      value: { films: films(1), lastPage: 1_000_000_000 },
    }));
    await readLetterboxdProfile('a', getPage);
    expect(getPage.mock.calls.length).toBeLessThanOrEqual(MAX_PAGES);
  });

  it('given page 3 fails halfway, when the profile is read, then it is an error and not a partial history', async () => {
    const r = await readLetterboxdProfile('a', async (_, p) =>
      p === 3
        ? { ok: false, error: 'unreachable' }
        : { ok: true, value: { films: films(2, p * 2), lastPage: 5 } },
    );
    expect(r).toEqual({ ok: false, error: { kind: 'profile-unreadable' } });
  });
});
