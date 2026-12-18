import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

// The server reads our own synthetic showtimes file of test/fixtures/showtimes, as it does once
// the scheduled job reads the chains, with Sitedigo switched off.
const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe('AC-37 · showtimes', () => {
  // The synthetic file is of 7 December 2026: that morning in Buenos Aires, nothing has started.
  test.beforeEach(({ page }) => page.clock.setFixedTime('2026-12-07T13:00:00Z'));

  test('given the showtimes source, when the page is opened, then each film shows its cinema, day and time', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/showtimes');
    const films = page
      .getByTestId('showtimes')
      .getByRole('listitem')
      .filter({ has: page.locator('details') });
    await expect(films).toHaveCount(4);
    const undertow = films.filter({ hasText: 'Mar de fondo (2026)' });
    // The next screening is in sight, and the rest open under it.
    await expect(undertow.locator('summary')).toContainText('Today, 15:00');
    await expect(undertow.locator('summary')).toContainText('Sala Uno');
    await undertow.getByText('+2 more').click();
    await expect(undertow).toContainText('Sala Uno');
    await expect(undertow).toContainText('Mon 7 Dec 15:00 · 18:30');
    await expect(undertow).toContainText('Cine del Puerto');
    await expect(undertow).toContainText('Tue 8 Dec 21:00');
    await expect(undertow.getByRole('link', { name: 'Sala Uno' })).toHaveAttribute(
      'href',
      'https://www.atlascines.com/pelicula/mar-de-fondo',
    );
    await expect(page.getByRole('link', { name: 'Atlas', exact: true })).toHaveAttribute(
      'href',
      'https://www.atlascines.com/',
    );
    await expect(page.getByRole('link', { name: 'Sitedigo' })).toHaveCount(0);
    await expect(page.getByText('could not read all the listings of Cinemark Hoyts')).toBeVisible();
    await expect(page.getByText('Bring your Letterboxd export')).toBeVisible();
    await noSidewaysScroll(page);
  });

  test('given a person with ratings, when the showtimes are opened, then the films are in the order of the prediction, each with its interval', async ({
    page,
  }) => {
    const posted: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST') posted.push(new URL(r.url()).pathname);
    });
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/import');
    await page.locator('input[accept^=".zip"]').setInputFiles({
      name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
      mimeType: 'application/zip',
      buffer: fixtureZip(),
    });
    await expect(page.getByTestId('summary')).toBeVisible();
    await page.getByRole('link', { name: 'Showtimes' }).click();

    const ranked = page
      .getByTestId('showtimes-ranked')
      .getByRole('listitem')
      .filter({ has: page.locator('details') });
    await expect(ranked).toHaveCount(2);
    // The new film by the director of a film this person rated 4.5 comes first.
    await expect(ranked.nth(0)).toContainText('Mar de fondo (2026)');
    await expect(ranked.nth(1)).toContainText('Ruido blanco (2025)');
    for (const item of await ranked.allTextContents())
      expect(item).toMatch(/About \d(\.\d)?★, between/);

    // A film already watched, and one the catalog does not have, are still listed, after.
    const rest = page.getByTestId('showtimes-rest');
    await expect(rest).toContainText('The Lighthouse of the South (2019)');
    await expect(rest).toContainText('Una película que no está (2026)');
    // Nothing about the export goes to the server but titles and years to the catalog.
    expect(posted.every((p) => p === '/api/catalog/candidates')).toBe(true);
    await noSidewaysScroll(page);
  });

  test('given cinemas in two cities, when a city and a zone are picked, then only their screenings show, and nothing is asked of the browser', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/showtimes');
    const films = page
      .getByTestId('showtimes')
      .getByRole('listitem')
      .filter({ has: page.locator('details') });
    const city = page.getByRole('combobox', { name: 'City' });

    // Buenos Aires first: the cinema of Rosario does not show at all.
    await expect(city).toHaveValue('Buenos Aires');
    await expect(films).toHaveCount(4);
    await expect(page.getByTestId('showtimes')).not.toContainText('Sala Litoral');

    // A zone narrows the city: the film on only in the city itself goes away.
    await page.getByRole('combobox', { name: 'Zone' }).selectOption('South of it');
    await expect(films).toHaveCount(3);
    await expect(page.getByTestId('showtimes')).not.toContainText('The Lighthouse of the South');
    const mar = films.filter({ hasText: 'Mar de fondo (2026)' });
    await expect(mar.locator('summary')).toContainText('Tue 8 Dec, 21:00');
    await expect(mar).toContainText('The only one');

    // Another city is another page of films, with its zone picked anew.
    await city.selectOption('Rosario');
    await expect(films).toHaveCount(1);
    await expect(films.first()).toContainText('The Lighthouse of the South');
    await films.first().locator('summary').click();
    await expect(films.first()).toContainText('Sala Litoral');
    await expect(films.first()).not.toContainText('Sala Uno');

    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    await noSidewaysScroll(page);
  });

  test('given a day is picked, then only its screenings show, and what already started never does', async ({
    page,
  }) => {
    await page.clock.setFixedTime('2026-12-07T18:30:00Z');
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/showtimes');
    const films = page
      .getByTestId('showtimes')
      .getByRole('listitem')
      .filter({ has: page.locator('details') });
    const mar = films.filter({ hasText: 'Mar de fondo (2026)' });
    // At 15:30 in Buenos Aires, the screening of 15:00 is gone.
    await expect(mar.locator('summary')).toContainText('Today, 18:30');

    const days = page.getByRole('group', { name: 'Day' });
    await expect(days.getByRole('button', { name: 'Any day' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await days.getByRole('button', { name: 'Tue 8 Dec' }).click();
    await expect(films).toHaveCount(1);
    await expect(mar.locator('summary')).toContainText('Cine del Puerto');
    await noSidewaysScroll(page);
  });

  test('given the source fails, when the page is opened, then it says so and offers to pick among single films', async ({
    page,
  }) => {
    await page.route('**/api/showtimes', (route) =>
      route.fulfill({ status: 503, json: { error: 'showtimes-unavailable' } }),
    );
    await openPage(page, '/showtimes');
    await expect(page.getByRole('status')).toHaveText('We could not read the showtimes right now.');
    const pick = page.getByTestId('pick-among-films');
    await expect(pick.getByRole('link', { name: 'Watch next' })).toHaveAttribute(
      'href',
      '/recommendations',
    );
    await expect(pick.getByRole('link', { name: 'Similar films' })).toHaveAttribute(
      'href',
      '/similar',
    );
  });
});
