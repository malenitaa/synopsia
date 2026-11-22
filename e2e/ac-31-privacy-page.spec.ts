import { expect, test } from '@playwright/test';

test.describe('AC-31 · privacy page', () => {
  test('given anyone, when they open the privacy page, then they read what is processed, where, and what is never stored', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    // The site is called by its name in the header and in the title of the tab.
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveText('synopsia');
    await expect(page).toHaveTitle('synopsia · Film taste tools for your Letterboxd export');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
    for (const heading of [
      'What stays in your browser',
      'What reaches our server',
      'What is never stored',
    ]) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    }
    await expect(page.getByTestId('privacy')).toContainText('The file is never uploaded');
    await expect(page.getByTestId('privacy')).toContainText('titles and years');
    // The notice TMDB asks for is here, with the other sources, and not under each poster.
    await expect(page.getByTestId('privacy')).toContainText(
      'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    );
  });
});
