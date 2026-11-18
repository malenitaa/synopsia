import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

async function bringTheFixture(page: Page) {
  // The file input is in the page before it is interactive: wait until the page has loaded.
  await page.goto('/import', { waitUntil: 'networkidle' });
  await page.locator('input[accept^=".zip"]').setInputFiles({
    name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
    mimeType: 'application/zip',
    buffer: fixtureZip(),
  });
  await expect(page.getByTestId('summary')).toBeVisible();
  await page.getByRole('link', { name: 'Recommendations' }).click();
}

test.describe('AC-46 · Recommendations', () => {
  test('given a profile with ratings, when recommendations are asked for, then films they have not watched come out, each with a prediction and an interval', async ({
    page,
  }) => {
    const asked: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/')) asked.push(`${r.method()} ${new URL(r.url()).pathname}`);
    });
    await bringTheFixture(page);
    const list = page.getByTestId('recommendations');
    await expect(list.getByRole('listitem').first()).toBeVisible();
    // The synthetic population names six films; the export watched most of them.
    const items = await list.getByRole('listitem').allTextContents();
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item).toMatch(/About \d(\.\d)?★, between/);
    expect(items.join(' ')).not.toContain('Suspiro (1977)');
    // Nothing about the export goes to the server but titles and years to the catalog.
    expect(asked.filter((a) => a.startsWith('POST'))).toEqual(
      asked.filter((a) => a === 'POST /api/catalog/candidates'),
    );
  });

  test('given the population does not respond, when recommendations are asked for, then the page says they are not available', async ({
    page,
  }) => {
    await page.route('**/api/population**', (route) =>
      route.fulfill({ status: 503, json: { error: 'population-unavailable' } }),
    );
    await bringTheFixture(page);
    await expect(page.getByRole('status')).toContainText('not available');
  });
});
