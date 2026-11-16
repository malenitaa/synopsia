import { expect, type Request, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

test.describe('AC-01 · drop the export', () => {
  test('given a synthetic Letterboxd zip, when it is dropped on the page, then the films it read show up and no request carries the file', async ({
    page,
  }) => {
    await page.goto('/import');
    const requests: Request[] = [];
    page.on('request', (r) => requests.push(r));

    await page.locator('input[accept^=".zip"]').setInputFiles({
      name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
      mimeType: 'application/zip',
      buffer: fixtureZip(),
    });

    // Between each dt and its dd the browser leaves spaces: they are compared normalized.
    await expect(page.getByTestId('summary')).toHaveText(
      /Watched\s*8\s*Rated\s*6\s*Liked\s*3\s*Rewatches\s*1\s*In your watchlist\s*3/,
    );

    for (const r of requests) {
      expect(r.method(), r.url()).toBe('GET');
      expect(r.postData(), r.url()).toBeNull();
      expect(decodeURIComponent(r.url())).not.toContain('faro');
    }
  });
});
