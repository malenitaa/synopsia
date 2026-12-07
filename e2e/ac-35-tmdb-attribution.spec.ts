import { expect, test } from '@playwright/test';

test.describe('AC-35 · TMDB attribution', () => {
  // The notice sits on the privacy page with the other sources, so every page that can show a
  // poster, a synopsis or a photo has to lead there.
  for (const path of ['/dice', '/similar', '/compare', '/group']) {
    test(`given ${path}, which can show TMDB data, when it loads, then its footer leads to the TMDB notice`, async ({
      page,
    }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
      await expect(page.getByTestId('privacy')).toContainText(
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      );
    });
  }
});
