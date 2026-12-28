import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { handle } from '../../src/hooks.server.ts';

type Event = Parameters<typeof handle>[0]['event'];

/** A request as the hook sees it: its address and its headers are all it reads. */
const event = (path = '/', headers: Record<string, string> = {}) =>
  ({
    url: new URL(`https://synopsia.test${path}`),
    request: new Request(`https://synopsia.test${path}`, { headers }),
  }) as Event;

/** What a browser in Spanish sends when a person opens a link to the site from elsewhere. */
const FROM_OUTSIDE = {
  'accept-language': 'es-AR,es;q=0.9,en;q=0.8',
  'sec-fetch-dest': 'document',
  'sec-fetch-site': 'cross-site',
};

describe('the headers every answer carries', () => {
  it('says not to sniff types, sends no referrer and turns off what the site never uses', async () => {
    const response = await handle({
      event: event(),
      resolve: async () => new Response('x', { headers: { 'content-type': 'image/jpeg' } }),
    });
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(response.headers.get('permissions-policy')).toBe(
      'camera=(), microphone=(), geolocation=()',
    );
    expect(response.headers.get('content-type')).toBe('image/jpeg');
  });

  it('asks the browser to come back only over HTTPS for a year', async () => {
    const response = await handle({
      event: event(),
      resolve: async () => new Response('x'),
    });
    expect(response.headers.get('strict-transport-security')).toBe('max-age=31536000');
  });

  it('carries them on the answer that sends a browser in Spanish to the Spanish page', async () => {
    const response = await handle({
      event: event('/compare?username=someone', FROM_OUTSIDE),
      resolve: async () => new Response('x'),
    });
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('/es/compare?username=someone');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('strict-transport-security')).toBe('max-age=31536000');
  });
});

describe('the content security policy of what is not a page', () => {
  const policyOf = async (headers: Record<string, string>) =>
    (
      await handle({ event: event('/api/x'), resolve: async () => new Response('x', { headers }) })
    ).headers.get('content-security-policy');

  it('lets nothing load and keeps it out of frames', async () => {
    expect(await policyOf({ 'content-type': 'application/json' })).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
  });

  it('leaves alone the one an answer already has, and a page, which has its own', async () => {
    const own = "default-src 'none'; sandbox";
    expect(await policyOf({ 'content-type': 'image/png', 'content-security-policy': own })).toBe(
      own,
    );
    expect(await policyOf({ 'content-type': 'text/html' })).toBeNull();
  });
});

describe('the headers the host adds to the files it serves without asking us', () => {
  type Rule = { source: string; headers: { key: string; value: string }[] };
  const rules = (
    existsSync('vercel.json') ? JSON.parse(readFileSync('vercel.json', 'utf8')).headers : []
  ) as Rule[];
  const headersOf = (path: string) =>
    Object.fromEntries(
      rules
        .filter((rule) => new RegExp(`^${rule.source}$`).test(path))
        .flatMap((rule) => rule.headers.map((h) => [h.key.toLowerCase(), h.value])),
    );

  it('are the ones our own answers carry, on every file of static/ and of the build', async () => {
    const ours = await handle({
      event: event('/api/x'),
      resolve: async () => Response.json({}),
    });
    const files = readdirSync('static', { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && !file.name.startsWith('.'))
      .map((file) => `${file.parentPath}/${file.name}`.replace(/^static/, ''));
    expect(files).toContain('/robots.txt');
    for (const path of [...files, '/_app/immutable/entry/start.js', '/_app/version.json']) {
      const given = headersOf(path);
      for (const name of [
        'x-content-type-options',
        'referrer-policy',
        'permissions-policy',
        'content-security-policy',
      ]) {
        expect(given[name], `${name} of ${path}`).toBe(ours.headers.get(name));
      }
    }
  });

  it('never put a policy on a page, which would lose its own', () => {
    for (const path of ['/', '/es', '/compare', '/es/compare', '/privacy', '/nope', '/apps']) {
      expect(headersOf(path)['x-content-type-options'], path).toBe('nosniff');
      expect(headersOf(path), path).not.toHaveProperty('content-security-policy');
    }
  });
});

describe('what the answer to a page depends on', () => {
  const VARY = 'accept-language, sec-fetch-dest, sec-fetch-site';
  const varyOf = async (path: string, headers: Record<string, string> = {}) =>
    (
      await handle({ event: event(path, headers), resolve: async () => new Response('x') })
    ).headers.get('vary');

  it('is said the same on the English page and on the way to the Spanish one, so a cache never mixes them', async () => {
    expect(await varyOf('/compare')).toBe(VARY);
    expect(await varyOf('/compare', FROM_OUTSIDE)).toBe(VARY);
  });

  it('is not said where the language changes nothing', async () => {
    expect(await varyOf('/es/compare', FROM_OUTSIDE)).toBeNull();
    expect(await varyOf('/api/showtimes', FROM_OUTSIDE)).toBeNull();
  });
});

describe('who is sent to the Spanish page', () => {
  const answer = (path: string, headers: Record<string, string>) =>
    handle({ event: event(path, headers), resolve: async () => new Response('x') });

  it('given a browser in Spanish that arrives from outside, when it asks for the home page, then it is sent to /es', async () => {
    const response = await answer('/', { ...FROM_OUTSIDE, 'sec-fetch-site': 'none' });
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('/es');
  });

  it('given a move inside the site, when the English page is asked for, then it is served: the way to English has to work', async () => {
    const response = await answer('/compare', { ...FROM_OUTSIDE, 'sec-fetch-site': 'same-origin' });
    expect(response.status).toBe(200);
  });

  it('given a browser that does not say where it comes from, when it asks for a page, then it is left where it asked to be', async () => {
    const { 'sec-fetch-site': _, ...unsaid } = FROM_OUTSIDE;
    expect((await answer('/compare', unsaid)).status).toBe(200);
  });

  it('given a browser in another language, or a page already in Spanish, when it is asked for, then nobody is moved', async () => {
    expect((await answer('/compare', { ...FROM_OUTSIDE, 'accept-language': 'en-US' })).status).toBe(
      200,
    );
    expect((await answer('/es/compare', FROM_OUTSIDE)).status).toBe(200);
  });

  it('given what is not a page, when it is asked for, then it is answered as it is', async () => {
    expect((await answer('/api/population', FROM_OUTSIDE)).status).toBe(200);
    expect((await answer('/health', FROM_OUTSIDE)).status).toBe(200);
    expect((await answer('/compare', { ...FROM_OUTSIDE, 'sec-fetch-dest': 'image' })).status).toBe(
      200,
    );
  });

  it('given a form sent to a page, when it arrives, then it is not turned into a visit', async () => {
    const posted = {
      url: new URL('https://synopsia.test/compare'),
      request: new Request('https://synopsia.test/compare', {
        method: 'POST',
        headers: FROM_OUTSIDE,
      }),
    } as Event;
    const response = await handle({ event: posted, resolve: async () => new Response('x') });
    expect(response.status).toBe(200);
  });
});
