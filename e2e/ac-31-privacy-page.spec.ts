import { expect, test } from '@playwright/test';

test.describe('AC-31 · privacy page', () => {
  test('given anyone, when they open the privacy page, then they read what is processed, where, and what is never stored', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    // The site is called by its name in the header and in the title of the tab.
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveText('synopsia');
    await expect(page).toHaveTitle('synopsia · Film taste tools from your own export');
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

  for (const [path, sentence] of [
    ['/privacy', 'our server reads them from a file we build from what the cinemas publish'],
    [
      '/es/privacy',
      'nuestro servidor la lee de un archivo que armamos con lo que publican los cines',
    ],
  ] as const) {
    test(`given ${path}, when it says where the showtimes come from, then it is the source the server reads`, async ({
      page,
      request,
    }) => {
      // The server credits whoever it read: the cinemas, when it reads our own file.
      const { credits } = await (await request.get('/api/showtimes')).json();
      expect(credits.map((c: { name: string }) => c.name)).toEqual(['Atlas']);
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.getByTestId('privacy')).toContainText(sentence);
      await expect(page.getByTestId('privacy')).not.toContainText('Sitedigo');
    });
  }

  for (const [path, heading, cinemas] of [
    ['/privacy', 'Links that leave the site', 'the site of a cinema'],
    ['/es/privacy', 'Los links que salen del sitio', 'el sitio de un cine'],
  ] as const) {
    test(`given ${path}, when it says which links leave the site, then it names Dónde ver and the cinemas and what goes with them`, async ({
      page,
    }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      const links = page.getByTestId('links-out');
      await expect(links).toContainText('Dónde ver');
      await expect(links).toContainText('TMDB');
      await expect(links).toContainText(cinemas);
    });
  }
});
