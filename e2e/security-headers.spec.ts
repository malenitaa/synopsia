import { expect, test } from '@playwright/test';

test('a page comes with a content security policy that keeps it to its own origin and out of frames', async ({
  request,
}) => {
  const response = await request.get('/');
  const csp = response.headers()['content-security-policy'] ?? '';
  for (const directive of [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ]) {
    expect(csp).toContain(directive);
  }
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
});

test('an answer that is not a page lets nothing load, stays out of frames and is not guessed', async ({
  request,
}) => {
  const response = await request.get('/api/showtimes');
  expect(response.status()).toBe(200);
  expect(response.headers()).toMatchObject({
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  });
});
