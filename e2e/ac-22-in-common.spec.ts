import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

async function compareTheFixtureWithItself(page: Page) {
  // The file input is in the page before it is interactive: wait until the page has loaded.
  await page.goto('/compare', { waitUntil: 'networkidle' });
  await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
  await expect(page.getByTestId('mine-ready')).toBeVisible();
  await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
}

test.describe('AC-22 · what two people have in common', () => {
  test('given two histories, when the compatibility is shown, then what they have in common and their favorites side by side come with it, and the table is asked for as a whole', async ({
    page,
  }) => {
    const rarity = page.waitForRequest('**/api/rarity');
    await compareTheFixtureWithItself(page);
    // The table is the same for everyone: the request carries nothing about either history.
    expect(new URL((await rarity).url()).search).toBe('');
    await expect(page.getByTestId('matches')).toContainText('What you have in common');
    await expect(page.getByTestId('side-by-side')).toContainText('Side by side');
  });

  test('given the table does not respond, when two histories are compared, then the compatibility and the rest still show', async ({
    page,
  }) => {
    await page.route('**/api/rarity', (route) =>
      route.fulfill({ status: 503, json: { error: 'rarity-unavailable' } }),
    );
    await compareTheFixtureWithItself(page);
    await expect(page.getByTestId('compatibility-value')).toBeVisible();
    await expect(page.getByTestId('matches')).toBeVisible();
    await expect(page.getByTestId('side-by-side')).toBeVisible();
  });
});
