import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OWN_FORMAT } from '#adapters/cinemas/own-file.ts';

vi.mock('$app/server', () => ({ read: () => new Response('') }));

const START = new Date('2026-12-07T15:00:00Z');
const minutesLater = (minutes: number) => new Date(START.getTime() + minutes * 60_000);

const file = (updated: string) => ({
  format: OWN_FORMAT,
  updated,
  credits: [],
  missing: [],
  cinemas: {},
  films: [],
});
const good = (updated = '2026-12-07T12:00:00Z') => Response.json(file(updated));
const refused = () => new Response('', { status: 403 });
const odd = () => Response.json({ message: 'maintenance' });

let asked = 0;
let source: () => Response;
let answer: typeof import('../../src/composition.server.ts').answerShowtimesOfTheWeek;
let GET: () => Promise<Response>;

beforeEach(async () => {
  asked = 0;
  vi.stubEnv('SHOWTIMES_SOURCE', 'own');
  vi.stubEnv('SHOWTIMES_FILE', undefined);
  vi.stubEnv('CATALOG_FILE', 'test/fixtures/catalog/films.json');
  vi.stubGlobal('fetch', async () => {
    asked += 1;
    return source();
  });
  // What the server keeps in memory starts empty in each test.
  vi.resetModules();
  ({ answerShowtimesOfTheWeek: answer } = await import('../../src/composition.server.ts'));
  GET = (await import('../../src/routes/api/showtimes/+server.ts')).GET as unknown as typeof GET;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('how long the server keeps a read of the showtimes', () => {
  it.each([
    ['refuses', refused],
    ['answers something that is not the showtimes', odd],
  ])(
    'given a source that %s, when 20 visits come, then it is asked once, and again after five minutes',
    async (_, bad) => {
      source = bad;
      for (let i = 0; i < 20; i++) expect((await answer(minutesLater(i / 5))).status).toBe(503);
      expect(asked).toBe(1);

      source = good;
      expect((await answer(minutesLater(6))).status).toBe(200);
      expect(asked).toBe(2);
    },
  );

  it('given a good source, when visits come within half an hour, then it is asked once', async () => {
    source = good;
    await Promise.all([answer(START), answer(START)]);
    await answer(minutesLater(29));
    expect(asked).toBe(1);
    await answer(minutesLater(31));
    expect(asked).toBe(2);
  });

  it.each([
    ['refuses', refused],
    ['answers something else', odd],
  ])(
    'given a file already read, when the source later %s, then that file is still shown and the source asked again after five minutes',
    async (_, bad) => {
      source = good;
      const first = await answer(START);

      source = bad;
      expect(await answer(minutesLater(31))).toEqual(first);
      expect(await answer(minutesLater(33))).toEqual(first);
      expect(asked).toBe(2);

      source = () => good('2026-12-07T15:30:00Z');
      expect((await answer(minutesLater(37))).body).toMatchObject({ updated: '2026-12-07T12:30' });
      expect(asked).toBe(3);
    },
  );

  it('given a source that refuses, when the page asks, then the answer may be cached for a minute only', async () => {
    source = refused;
    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60');
  });
});
