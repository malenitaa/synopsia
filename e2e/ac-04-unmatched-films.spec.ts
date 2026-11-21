import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

// The server of these tests runs with the synthetic catalog in test/fixtures/catalog/.
test.describe('AC-04 · unmatched films', () => {
  test('given a synthetic export, when it is dropped on the page, then it says how many films were recognized and lists the ones that were not', async ({
    page,
  }) => {
    await openPage(page, '/import');
    const lookup = page.waitForRequest('**/api/catalog/candidates');
    await page.locator('input[accept^=".zip"]').setInputFiles({
      name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
      mimeType: 'application/zip',
      buffer: fixtureZip(),
    });

    // What leaves the browser is titles and years, and nothing else.
    const sent = (await lookup).postDataJSON() as { films: Record<string, unknown>[] };
    expect(sent.films).toHaveLength(11);
    for (const film of sent.films) expect(Object.keys(film).sort()).toEqual(['title', 'year']);

    const recognition = page.getByTestId('recognition');
    await expect(recognition).toContainText('We recognized 5 of your 11 films.');
    await expect(recognition).toContainText('1 film shares title and year with another film');

    await recognition.getByText('5 films we did not recognize').click();
    const unrecognized = recognition.getByRole('listitem');
    await expect(unrecognized).toHaveCount(5);
    await expect(unrecognized.filter({ hasText: 'Ñandú en la ciudad (1987)' })).toHaveCount(1);
    await expect(unrecognized.filter({ hasText: 'El faro del sur' })).toHaveCount(0);
  });
});
