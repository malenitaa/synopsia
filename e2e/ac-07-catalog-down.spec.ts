import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

test.describe('AC-07 · catalog down', () => {
  test('given the catalog does not respond, when an export is dropped, then the films are read anyway and the page says what will be missing', async ({
    page,
  }) => {
    await page.route('**/api/catalog/candidates', (route) =>
      route.fulfill({ status: 503, json: { error: 'catalog-unavailable' } }),
    );
    await openPage(page, '/import');
    await page.locator('input[accept^=".zip"]').setInputFiles({
      name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
      mimeType: 'application/zip',
      buffer: fixtureZip(),
    });

    await expect(page.getByTestId('summary')).toHaveText(/Watched\s*8/);
    await expect(page.getByTestId('recognition')).toContainText(
      'We could not reach the film catalog.',
    );
  });
});
