import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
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

// Drops files or folders from disk on the first field through the Chrome DevTools Protocol,
// the way a drag from the system arrives: a folder becomes a directory entry.
async function dropPaths(page: Page, files: string[]) {
  const box = await page.locator('.export-drop').first().boundingBox();
  if (!box) throw new Error('the field is not on the page');
  const cdp = await page.context().newCDPSession(page);
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const data = { items: [], files, dragOperationsMask: 1 };
  for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
    await cdp.send('Input.dispatchDragEvent', { type, ...at, data });
  }
}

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

  test('given /import on a phone, when the unzipped folder is dropped, then its films show up as from the zip', async ({
    page,
  }) => {
    await openPage(page, '/import');
    // A drop with paths on disk, as the browser gets it from the system: the folder arrives as a
    // directory entry, not as loose files.
    await dropPaths(page, [resolve('test/fixtures/letterboxd')]);
    await expect(page.getByTestId('summary')).toHaveText(
      /Watched\s*8\s*Rated\s*6\s*Liked\s*3\s*Rewatches\s*1\s*In your watchlist\s*3/,
    );
  });

  test('given /import on a phone, when loose CSVs of the export are dropped, then nothing is read and the missing file is named', async ({
    page,
  }) => {
    await openPage(page, '/import');
    const loose = ['watched.csv', 'ratings.csv', 'diary.csv', 'watchlist.csv'];
    await dropPaths(
      page,
      loose.map((f) => resolve('test/fixtures/letterboxd', f)),
    );
    await expect(page.getByRole('alert')).toContainText('likes/films.csv');
    await expect(page.getByTestId('summary')).toHaveCount(0);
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
