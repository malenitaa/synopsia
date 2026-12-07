import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { readLetterboxdExport } from '../src/adapters/letterboxd-export/read-export.ts';
import { codeLink } from '../src/adapters/profile-code/link.ts';
import { buildCode } from '../src/adapters/profile-code/profile-code.ts';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const FIELD = 'input[accept=".zip,.csv,.txt"]';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

function code(level: 'history' | 'watchlist') {
  const history = readLetterboxdExport(fixtureFiles());
  if (!history.ok) throw new Error('the fixture could not be read');
  return buildCode(history.value, level);
}

test.describe('the profile code as a link', () => {
  test('given a link someone sent, when it is opened, then their history is there and the code leaves the address', async ({
    page,
    baseURL,
  }) => {
    await openPage(page, codeLink(baseURL ?? '', code('history')));
    await expect(page.getByTestId('theirs-ready')).toContainText('8 watched');
    expect(new URL(page.url()).hash).toBe('');

    await page.locator(FIELD).first().setInputFiles(zip());
    await expect(page.getByTestId('mine-ready')).toContainText('8 watched');
    await expect(page.getByTestId('compatibility')).toBeVisible();
  });

  test('given a link that carries only a watchlist, when it is opened, then the page says a comparison needs the history', async ({
    page,
    baseURL,
  }) => {
    await openPage(page, codeLink(baseURL ?? '', code('watchlist')));
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByTestId('theirs-ready')).toHaveCount(0);
  });

  test('given your export, when you build your code, then the page offers it as a link to the comparison', async ({
    page,
  }) => {
    await openPage(page, '/import');
    await page.locator(FIELD).first().setInputFiles(zip());
    await expect(page.getByTestId('summary')).toBeVisible();
    await page.getByRole('link', { name: 'Build my profile code' }).first().click();
    await page.getByLabel('My history with ratings').check();

    const href = await page.getByTestId('code-link').getAttribute('href');
    expect(href).toBe(codeLink(new URL(page.url()).origin, code('history')));
  });
});
