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
    expect(response.headers.get('vary')).toBe('accept-language');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('strict-transport-security')).toBe('max-age=31536000');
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
