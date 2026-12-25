import { expect, test } from '@playwright/test';

test.describe('AC-47 · Find Similar Films', () => {
  test('given a film from the catalog, when similar ones are asked for, then they come out ordered by similarity, each with the reason why', async ({
    page,
  }) => {
    const asked: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/')) asked.push(`${r.method()} ${new URL(r.url()).pathname}`);
    });
    await page.goto('/similar', { waitUntil: 'networkidle' });
    await page.getByLabel('Film title').fill('lighthouse');
    await page.getByRole('button', { name: 'The Lighthouse of the South (2019)' }).click();

    const similar = page.getByTestId('similar');
    await expect(similar.getByRole('heading')).toContainText('The Lighthouse of the South (2019)');
    // A wall of posters, each with its title; why each one is there opens below it.
    const films = similar.locator('ol > li summary .similar-title');
    await expect(films).toHaveText([
      'Coffee with Rain (2015)',
      'Fog, Again (2021)',
      'Los otros de enfrente (1999)',
    ]);
    const first = similar.locator('ol > li details').first();
    await expect(first).toHaveAttribute('open');
    await expect(first.getByText('Argentina', { exact: true })).toBeVisible();
    await expect(first).toContainText('512 rated both');
    await expect(first).toContainText('74% liked or disliked both');
    // The others stay closed until they are opened.
    const second = similar.locator('ol > li details').nth(1);
    await expect(second).not.toHaveAttribute('open');
    await second.locator('summary').click();
    await expect(second).toHaveAttribute('open');
    // Only the id of the film went to the server, and nothing was posted.
    expect(asked).toContain('GET /api/films/Q900001/similar');
    expect(asked.filter((a) => a.startsWith('POST'))).toEqual([]);
  });

  test('given similar films, when a film has a TMDB id, then it links to where to watch it on Dónde ver, and a film without one does not', async ({
    page,
  }) => {
    await page.goto('/similar', { waitUntil: 'networkidle' });
    await page.getByLabel('Film title').fill('lighthouse');
    await page.getByRole('button', { name: 'The Lighthouse of the South (2019)' }).click();

    const similar = page.getByTestId('similar');
    await expect(similar.locator('ol > li')).toHaveCount(3);
    // The picked film and a similar one with a TMDB id: the link carries that id and nothing
    // else, and opens in a new tab.
    for (const [film, tmdbId] of [
      ['The Lighthouse of the South (2019)', '900001'],
      ['Fog, Again (2021)', '900002'],
    ]) {
      const link = similar.getByRole('link', {
        name: `Where to watch ${film}, on Dónde ver, in a new tab`,
      });
      await expect(link).toHaveText('Where to watch');
      await expect(link).toHaveAttribute('href', `https://catalogio.vercel.app/?tmdb=${tmdbId}`);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener');
    }
    // Two similar films have no TMDB id: their tiles show no link.
    for (const film of ['Coffee with Rain (2015)', 'Los otros de enfrente (1999)']) {
      const tile = similar.locator('ol > li').filter({ hasText: film });
      await expect(tile).toHaveCount(1);
      await expect(tile.getByRole('link')).toHaveCount(0);
    }
    await expect(similar.getByRole('link', { name: /^Where to watch/ })).toHaveCount(2);
  });

  test('given someone who directs and acts in both films, when similar ones are asked for, then they come out, with that name once', async ({
    page,
  }) => {
    const film = (id: string, title: string) => ({
      id,
      title,
      otherTitles: [],
      year: 1994,
      imdbId: null,
      tmdbId: null,
      directors: ['Q1'],
      cast: ['Q1'],
      countries: [],
      composers: [],
      genres: [],
    });
    await page.route('**/api/films/*/similar', (route) =>
      route.fulfill({
        json: {
          citation: '',
          film: film('Q900001', 'One'),
          similar: [
            {
              film: film('Q900002', 'Two'),
              similarity: 0.5,
              raters: 10,
              agreed: 0.9,
              shared: [
                { kind: 'directors', id: 'Q1', label: 'Someone Invented' },
                { kind: 'cast', id: 'Q1', label: 'Someone Invented' },
              ],
            },
          ],
        },
      }),
    );
    await page.goto('/similar', { waitUntil: 'networkidle' });
    await page.getByLabel('Film title').fill('lighthouse');
    await page.getByRole('button', { name: 'The Lighthouse of the South (2019)' }).click();
    const similar = page.getByTestId('similar');
    await expect(similar).toContainText('Two (1994)');
    await expect(similar.locator('.similar-tag')).toHaveText(['Someone Invented']);
  });

  test('given the table of similar films is down, when similar ones are asked for, then the page says they are not available', async ({
    page,
  }) => {
    await page.route('**/api/films/**', (route) =>
      route.fulfill({ status: 503, json: { error: 'similar-unavailable' } }),
    );
    await page.goto('/similar', { waitUntil: 'networkidle' });
    await page.getByLabel('Film title').fill('lighthouse');
    await page.getByRole('button', { name: 'The Lighthouse of the South (2019)' }).click();
    await expect(page.getByRole('status')).toContainText('not available');
  });
});
