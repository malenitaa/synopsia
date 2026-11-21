import { expect, type Request, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

test.describe('AC-01 · drop the export', () => {
  test('given a synthetic Letterboxd zip, when it is dropped on the page, then the films it read show up and no request carries the file', async ({
    page,
  }) => {
    await openPage(page, '/import');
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

    // The only thing sent is the catalog lookup, and it carries titles and years: no ratings,
    // no likes, no dates and none of the file itself.
    for (const r of requests) {
      expect(decodeURIComponent(r.url())).not.toContain('faro');
      if (r.url().endsWith('/api/catalog/candidates')) {
        const sent = r.postDataJSON() as { films: Record<string, unknown>[] };
        for (const film of sent.films) expect(Object.keys(film).sort()).toEqual(['title', 'year']);
        expect(r.postData()).not.toMatch(/Rating|boxd\.it|2025-0/);
      } else {
        expect(r.method(), r.url()).toBe('GET');
        expect(r.postData(), r.url()).toBeNull();
      }
    }
  });

  test('given the import page, when the person has no export yet, then a link takes them straight to the Letterboxd page that exports it', async ({
    page,
  }) => {
    await openPage(page, '/import');

    await expect(
      page.getByRole('link', { name: 'Open the export page on Letterboxd' }),
    ).toHaveAttribute('href', 'https://letterboxd.com/settings/data/');
  });
});
