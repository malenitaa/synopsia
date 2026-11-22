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
