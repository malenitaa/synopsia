import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

test.describe('AC-57 · a film pair that matches the compatibility', () => {
  test('given two histories, when the compatibility is shown, then a film pair, or why there is none yet, comes with it', async ({
    page,
  }) => {
    // The file input is in the page before it is interactive: wait until the page has loaded.
    await page.goto('/compare', { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
    await expect(page.getByTestId('mine-ready')).toBeVisible();
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());

    const pair = page.getByTestId('compatibility').getByTestId('film-pair');
    await expect(pair).toContainText('As a film pair');
    await expect(pair).toContainText(/ · .+ \(\d{4}\) · |Too soon/);
  });
});
