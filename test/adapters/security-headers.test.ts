import { describe, expect, it } from 'vitest';
import { handle } from '../../src/hooks.server.ts';

describe('the headers every answer carries', () => {
  it('says not to sniff types, sends no referrer and turns off what the site never uses', async () => {
    const response = await handle({
      // The hook only passes the event on; nothing in it is read.
      event: {} as Parameters<typeof handle>[0]['event'],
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
      event: {} as Parameters<typeof handle>[0]['event'],
      resolve: async () => new Response('x'),
    });
    expect(response.headers.get('strict-transport-security')).toBe('max-age=31536000');
  });
});
