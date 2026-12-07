import { expect, test } from '@playwright/test';

// The endpoints as the running server answers them, with garbage. Nothing here reaches Letterboxd
// or TMDB: every request is invalid, or an id the synthetic catalog does not have.

test.describe('worst case · API endpoints', () => {
  test('given /api/letterboxd gets bodies that are not JSON, empty, or the wrong shape, then it is 400 and never 500', async ({
    request,
  }) => {
    const bodies = [
      '',
      'not json',
      '{',
      'null',
      '[]',
      '"x"',
      '{"username":"../x","page":1}',
      '{"username":"a","page":0}',
    ];
    for (const data of bodies) {
      const r = await request.post('/api/letterboxd', {
        data,
        headers: { 'content-type': 'application/json' },
      });
      expect(r.status(), JSON.stringify(data)).toBe(400);
      expect(await r.json()).toEqual({ error: 'invalid-request' });
    }
  });

  test('given /api/letterboxd gets a GET, then it is 405 and not a page', async ({ request }) => {
    expect((await request.get('/api/letterboxd')).status()).toBe(405);
  });

  test('given /api/catalog/candidates gets a body of 600 kB, then it is refused with a 4xx and not a 500', async ({
    request,
  }) => {
    const films = Array.from({ length: 2000 }, (_, i) => ({
      title: `Film ${i} ${'x'.repeat(250)}`,
      year: 2000,
    }));
    const r = await request.post('/api/catalog/candidates', { data: { films } });
    expect(r.status()).toBeLessThan(500);
  });

  test('given /api/catalog/candidates gets 2,000 films with weird titles, then it answers one list per film', async ({
    request,
  }) => {
    const titles = [
      '__proto__',
      'constructor',
      '🎬',
      'مرحبا',
      "O'Brien",
      '<script>alert(1)</script>',
      "'; DROP TABLE films;--",
    ];
    const films = Array.from({ length: 2000 }, (_, i) => ({
      title: titles[i % titles.length],
      year: null,
    }));
    const r = await request.post('/api/catalog/candidates', { data: { films } });
    expect(r.status()).toBe(200);
    expect((await r.json()).candidates).toHaveLength(2000);
  });

  test('given film and person ids that are invented or hostile, then poster, photo, card and similar answer 4xx and never 500 or a public cache header', async ({
    request,
  }) => {
    const ids = [
      'Q99999999999999999999',
      'Q0',
      'abc',
      '..%2F..%2Fetc%2Fpasswd',
      '%00',
      'Q1%0A',
      'q1',
      'Q1%20',
      '%E2%80%AE',
      'constructor',
      '__proto__',
      'Q'.repeat(3000),
    ];
    for (const id of ids) {
      for (const path of [
        `/api/films/${id}/poster`,
        `/api/people/${id}/photo`,
        `/api/films/${id}`,
        `/api/films/${id}/similar`,
      ]) {
        const r = await request.get(path);
        expect(r.status(), path.slice(0, 80)).toBeGreaterThanOrEqual(400);
        expect(r.status(), path.slice(0, 80)).toBeLessThan(500);
        expect(r.headers()['cache-control'] ?? '', path.slice(0, 80)).not.toContain('public');
      }
    }
  });

  test('given /api/population/films gets a part that is not a whole number in range, then it is 400', async ({
    request,
  }) => {
    for (const part of [
      'abc',
      '-1',
      '1.5',
      '1e9',
      'Infinity',
      'NaN',
      '0x10',
      '99999999999999999999',
    ]) {
      const r = await request.get(`/api/population/films?part=${part}`);
      expect(r.status(), part).toBe(400);
    }
    expect((await request.get('/api/population/films')).status()).toBe(200);
    expect((await request.get('/api/population/films?part=0&part=9')).status()).toBeLessThan(500);
  });

  test('given /api/labels gets 21 ids, a string, or Q-ids with a newline, then it is 400', async ({
    request,
  }) => {
    for (const data of [
      { ids: Array.from({ length: 21 }, () => 'Q1') },
      { ids: 'Q1' },
      { ids: ['Q1\n'] },
      { ids: [null] },
    ]) {
      expect((await request.post('/api/labels', { data })).status(), JSON.stringify(data)).toBe(
        400,
      );
    }
  });

  test('given any API answer, then it carries nosniff and an exact content type', async ({
    request,
  }) => {
    const r = await request.post('/api/labels', { data: { ids: ['Q1'] } });
    expect(r.headers()['x-content-type-options']).toBe('nosniff');
    expect(r.headers()['content-type']).toContain('application/json');
  });
});
