import { expect, test } from '@playwright/test';

test.describe('a page that does not exist', () => {
  test('given an address with no page, when it is opened, then the answer is a 404 with a page of our own and a way back home', async ({
    page,
  }) => {
    const response = await page.goto('/no-such-page', { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(404);

    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('No such page');
    await expect(page).toHaveTitle('No such page · synopsia');
    // A search engine that follows a broken link does not keep it.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');

    await main.getByRole('link', { name: 'Back to the tickets' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('given a 375 px phone, when a page that does not exist is opened, then there is no horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/no-such-page', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('error-page')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
