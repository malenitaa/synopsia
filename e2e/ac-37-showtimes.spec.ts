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
    await undertow.getByText('3 screenings in 2 cinemas').click();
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
