import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.describe('AC-02 · IMDb export', () => {
  test('given the ratings CSV of IMDb, when it is dropped on the page, then its films show up and no request carries the file', async ({
    page,
  }) => {
    const bodies: string[] = [];
    page.on('request', (request) => bodies.push(request.postData() ?? ''));
    // The file input is in the page before it is interactive: wait until the page has loaded.
    await page.goto('/import', { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').setInputFiles({
      name: 'ratings.csv',
      mimeType: 'text/csv',
      buffer: readFileSync('test/fixtures/imdb/ratings.csv'),
    });

    await expect(page.getByTestId('summary')).toHaveText(/Watched\s*3\s*Rated\s*3/);
    await expect(page.getByTestId('recognition')).toBeVisible();
    // The catalog lookup carries the title, the year and the id IMDb gives each film, so a
    // film is found even under another title. No rating, date or other column goes with them.
    const lookup = bodies.find((body) => body.includes('"films"')) ?? '{}';
    expect(JSON.parse(lookup)).toEqual({
      films: [
        { title: 'The Lighthouse of the South', year: 2019, imdbId: 'tt9000001' },
        { title: 'Fog, Again', year: 2021, imdbId: 'tt9000002' },
        { title: 'A Film With "Quotes"', year: 1987, imdbId: 'tt9000003' },
      ],
    });
    expect(bodies.join('\n')).not.toMatch(/Your Rating|"rating"|2025-03-14|imdb\.com|Director/);
  });
});
