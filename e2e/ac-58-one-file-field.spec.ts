import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { readLetterboxdExport } from '../src/adapters/letterboxd-export/read-export.ts';
import { buildCode } from '../src/adapters/profile-code/profile-code.ts';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const FIELD = 'input[accept=".zip,.csv,.txt"]';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

const imdb = () => ({
  name: 'ratings.csv',
  mimeType: 'text/csv',
  buffer: readFileSync('test/fixtures/imdb/ratings.csv'),
});

function codeFile() {
  const history = readLetterboxdExport(fixtureFiles());
  if (!history.ok) throw new Error('the fixture could not be read');
  return {
    name: 'synopsia-code.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(buildCode(history.value, 'history')),
  };
}

test.describe('AC-58 · one file field', () => {
  test('given /compare on a phone, when your zip and their IMDb CSV go through the same kind of field, then both are read', async ({
    page,
  }) => {
    await openPage(page, '/compare');
    await page.locator(FIELD).first().setInputFiles(zip());
    await expect(page.getByTestId('mine-ready')).toContainText('8 watched');

    await page.locator(FIELD).first().setInputFiles(imdb());
    await expect(page.getByTestId('theirs-ready')).toContainText('3 watched');
  });

  test('given /compare on a phone, when the code file they sent goes through their field, then it opens', async ({
    page,
  }) => {
    await openPage(page, '/compare');
    await page.locator(FIELD).first().setInputFiles(zip());
    await expect(page.getByTestId('mine-ready')).toBeVisible();

    // Their side has one file field, and the box to paste a code stays next to it.
    await expect(page.locator(FIELD)).toHaveCount(1);
    await expect(page.getByLabel('Paste the code they sent you')).toBeVisible();
    await page.locator(FIELD).setInputFiles(codeFile());
    await expect(page.getByTestId('theirs-ready')).toContainText('8 watched');
  });

  test('given /import on a phone, when the unzipped folder is chosen with the link, then its films show up', async ({
    page,
  }) => {
    await openPage(page, '/import');
    await page.locator('input[webkitdirectory]').setInputFiles('test/fixtures/letterboxd');
    await expect(page.getByTestId('summary')).toHaveText(
      /Watched\s*8\s*Rated\s*6\s*Liked\s*3\s*Rewatches\s*1\s*In your watchlist\s*3/,
    );
  });

  test('given /import on a phone, when a file that is not an export is chosen, then the error says what the field takes', async ({
    page,
  }) => {
    await openPage(page, '/import');
    await page.locator(FIELD).setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Films to watch this week'),
    });
    await expect(page.getByRole('alert')).toContainText('the ratings CSV that IMDb exports');
  });
});
