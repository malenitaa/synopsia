import { expect, test } from '@playwright/test';

test.describe('AC-52 · language', () => {
  test.use({ locale: 'es-AR' });

  test('given a browser in Spanish, when the page loads, then it is in English, with no language switch and nothing stored', async ({
    page,
    context,
  }) => {
    await page.goto('/import');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Bring your Letterboxd export',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('button', { name: 'ES', exact: true })).toHaveCount(0);
    expect(await context.cookies()).toEqual([]);
  });
});
