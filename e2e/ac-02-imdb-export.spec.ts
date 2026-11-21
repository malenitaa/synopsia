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
    await page.locator('input[accept^=".csv"]').setInputFiles({
      name: 'ratings.csv',
      mimeType: 'text/csv',
      buffer: readFileSync('test/fixtures/imdb/ratings.csv'),
    });

    await expect(page.getByTestId('summary')).toHaveText(/Watched\s*3\s*Rated\s*3/);
    await expect(page.getByTestId('recognition')).toBeVisible();
    // Only titles and years go to the catalog lookup: no rating and no IMDb id.
    expect(bodies.join('\n')).not.toMatch(/tt9000001|Your Rating|"rating"/);
  });
});
