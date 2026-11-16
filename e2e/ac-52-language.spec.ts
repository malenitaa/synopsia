import { expect, test } from '@playwright/test';

test.describe('AC-52 · language', () => {
  test('given a browser in English, when the page loads, then it is in English and the switch changes it to Spanish and remembers it', async ({
    page,
  }) => {
    await page.goto('/import');
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText('Bring your Letterboxd export');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', { name: 'ES', exact: true }).click();
    await expect(heading).toHaveText('Traé tu export de Letterboxd');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    await page.reload();
    await expect(heading).toHaveText('Traé tu export de Letterboxd');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test.describe('with a browser in Spanish', () => {
    test.use({ locale: 'es-AR' });

    test('given a browser in Spanish, when the page loads, then it is in Spanish from the first paint', async ({
      page,
    }) => {
      const response = await page.goto('/import');
      expect(await response?.text()).toContain('Traé tu export de Letterboxd');
      await expect(page.locator('html')).toHaveAttribute('lang', 'es');
      await expect(page.getByRole('button', { name: 'ES', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });
});
