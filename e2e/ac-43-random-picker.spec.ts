import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const FOG = 'Fog, Again';
const LIGHTHOUSE = 'The Lighthouse of the South';
const UNKNOWN = 'Nowhere To Be Found';
// The smallest PNG there is, one transparent pixel.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

/** The dice with a watchlist of these films, once the catalog has been asked for them. */
async function openDice(page: Page, watchlist: [title: string, year: number][]) {
  const files = fixtureFiles();
  const rows = watchlist.map(([title, year]) => `2025-09-01,"${title}",${year},https://boxd.it/x`);
  const csv = ['Date,Name,Year,Letterboxd URI', ...rows].join('\n');
  files.set('watchlist.csv', new TextEncoder().encode(csv));
  await openPage(page, '/import');
  await page.locator('input[accept^=".zip"]').setInputFiles({
    name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync(Object.fromEntries(files))),
  });
  await expect(page.getByTestId('recognition')).toContainText('We recognized');
  await page.getByRole('link', { name: 'Roll the dice' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Roll the dice');
}

async function rollUntil(page: Page, title: string) {
  await expect(async () => {
    await page.getByRole('button', { name: /^Roll/ }).click();
    await expect(page.getByTestId('film').getByRole('heading')).toHaveText(title, { timeout: 100 });
  }).toPass({ intervals: [0] });
}

const card = (id: string, title: string, director: string) => ({
  id,
  title,
  year: 2021,
  directors: [director],
  synopsis: `A synopsis by ${director}.`,
});

test.describe('AC-43 · random picker', () => {
  test('given a card that takes long, when the next roll is a film the catalog does not have, then it never shows the card of the one before', async ({
    page,
  }) => {
    let letThrough = () => {};
    const held = new Promise<void>((resolve) => {
      letThrough = resolve;
    });
    await page.route('**/api/films/Q900002', async (route) => {
      await held;
      await route.fulfill({ json: card('Q900002', FOG, 'Director Of Fog') });
    });
    await openDice(page, [
      [FOG, 2021],
      [UNKNOWN, 2020],
    ]);
    await rollUntil(page, FOG);
    await rollUntil(page, UNKNOWN);

    const answered = page.waitForResponse('**/api/films/Q900002');
    letThrough();
    await (await answered).finished();
    // The answer is in the page, so a card that were to be shown gets the time to be.
    await page.waitForTimeout(300);
    await expect(page.getByTestId('film')).toContainText(UNKNOWN);
    await expect(page.getByTestId('film')).not.toContainText('Director Of Fog');
  });

  test('given a poster that fails, when another film comes out, then that one has its poster and the first still has none', async ({
    page,
  }) => {
    await page.route('**/api/films/Q900001', (route) =>
      route.fulfill({ json: card('Q900001', LIGHTHOUSE, 'Director Of Light') }),
    );
    await page.route('**/api/films/Q900002', (route) =>
      route.fulfill({ json: card('Q900002', FOG, 'Director Of Fog') }),
    );
    await page.route('**/api/films/Q900001/poster', (route) =>
      route.fulfill({ contentType: 'image/png', body: PIXEL }),
    );
    await page.route('**/api/films/Q900002/poster', (route) => route.fulfill({ status: 404 }));
    await openDice(page, [
      [FOG, 2021],
      [LIGHTHOUSE, 2019],
    ]);
    const film = page.getByTestId('film');

    const failed = page.waitForResponse('**/api/films/Q900002/poster');
    await rollUntil(page, FOG);
    await failed;
    await expect(film).toContainText('Director Of Fog');
    await expect(film.locator('img')).toHaveCount(0);

    await rollUntil(page, LIGHTHOUSE);
    await expect(film.getByRole('img', { name: `Poster of ${LIGHTHOUSE}` })).toBeVisible();
  });
});
