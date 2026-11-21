import { expect, test } from '@playwright/test';

// The deploy smoke test and the container health check ask this path.
test.describe('health check', () => {
  test('answers 200 with a plain body and is never cached', async ({ request }) => {
    const response = await request.get('/health');
    expect(response.status()).toBe(200);
    expect(await response.text()).toBe('ok');
    expect(response.headers()['cache-control']).toBe('no-store');
  });
});
