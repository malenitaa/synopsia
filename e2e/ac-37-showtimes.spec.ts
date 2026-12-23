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
    const films = page.getByTestId('showtimes').getByRole('listitem');
    await expect(films).toHaveCount(4);
    const undertow = films.filter({ hasText: 'Mar de fondo (2026)' });
    // The next screening is in sight, and the rest open in a dialog, so the wall does not move.
    await expect(undertow.getByRole('button')).toContainText('Today, 15:00');
    await expect(undertow.getByRole('button')).toContainText('Sala Uno');
    await undertow.getByRole('button').click();
    const dialog = page.getByRole('dialog', { name: 'Mar de fondo (2026)' });
    await expect(dialog.getByRole('button', { name: 'Today' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(dialog).toContainText('Sala Uno');
    await expect(dialog).not.toContainText('Cine del Puerto');
    // A time picked is a ticket, with the way to the cinema's own page.
    await dialog.getByRole('button', { name: '18:30' }).click();
    await expect(dialog).toContainText('Today, 18:30');
    await expect(dialog.getByRole('link')).toHaveAttribute(
      'href',
      'https://www.atlascines.com/pelicula/mar-de-fondo',
    );
    await dialog.getByRole('button', { name: 'Tue 8 Dec' }).click();
    await expect(dialog).toContainText('Cine del Puerto');
    await expect(dialog.getByRole('button', { name: '21:00' })).toBeVisible();
    await noSidewaysScroll(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(undertow.getByRole('button')).toBeFocused();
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

    const ranked = page.getByTestId('showtimes-ranked').getByRole('listitem');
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

  test('given the showtimes in Spanish, when they are opened, then each film has the title its cinemas show it under, in that order', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/es/showtimes');
    const films = page.getByTestId('showtimes').getByRole('listitem');
    await expect(films.locator('.title')).toHaveText([
      'El faro del sur (2019)',
      'Mar de fondo (2026)',
      'Ruido blanco (2025)',
      'Una película que no está (2026)',
    ]);
    await films.first().getByRole('button').click();
    const dialog = page.getByRole('dialog', { name: 'El faro del sur (2019)' });
    await expect(dialog).toContainText('Elegí una función');
    await expect(dialog).not.toContainText('The Lighthouse of the South');
  });

  test('given cinemas in two cities, when a city and a neighborhood are picked, then only their screenings show, and nothing is asked of the browser', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/showtimes');
    const films = page.getByTestId('showtimes').getByRole('listitem');
    const city = page.getByRole('button', { name: 'City' });
    const area = page.getByRole('button', { name: 'Neighborhood or town' });

    // Buenos Aires first: the cinema of Rosario does not show at all.
    await expect(city).toContainText('Buenos Aires');
    await expect(films).toHaveCount(4);
    await expect(page.getByTestId('showtimes')).not.toContainText('Sala Litoral');

    // The towns around the city are apart from its own neighborhoods.
    await area.click();
    const areas = page.getByRole('listbox', { name: 'Neighborhood or town' });
    await expect(
      areas.getByRole('group', { name: 'Buenos Aires City' }).getByRole('option'),
    ).toHaveText(['All of the city', 'Palermo']);
    await expect(
      areas.getByRole('group', { name: 'Greater Buenos Aires' }).getByRole('option'),
    ).toHaveText(['All of Greater Buenos Aires', 'Lomas de Zamora']);
    await expect(areas).toBeInViewport({ ratio: 1 });
    await noSidewaysScroll(page);

    // One narrows the showtimes: the film on only in Palermo goes away.
    await areas.getByRole('option', { name: 'Lomas de Zamora' }).click();
    await expect(areas).toHaveCount(0);
    await expect(area).toContainText('Lomas de Zamora');
    await expect(area).toBeFocused();
    await expect(films).toHaveCount(3);
    await expect(page.getByTestId('showtimes')).not.toContainText('The Lighthouse of the South');
    const mar = films.filter({ hasText: 'Mar de fondo (2026)' });
    await expect(mar.getByRole('button')).toContainText('Tue 8 Dec, 21:00');
    await expect(mar).toContainText('The only one');

    // Another city is another page of films, with its neighborhood picked anew, and the keyboard is enough.
    await city.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'Buenos Aires' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(city).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('r');
    await expect(page.getByRole('option', { name: 'Rosario' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(city).toContainText('Rosario');
    await expect(area).toHaveCount(0);
    await expect(films).toHaveCount(1);
    await expect(films.first()).toContainText('The Lighthouse of the South');
    await films.first().getByRole('button').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Sala Litoral');
    await expect(dialog).not.toContainText('Sala Uno');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);

    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    await noSidewaysScroll(page);
  });

  test('given a day is picked, then only its screenings show, and what already started never does', async ({
    page,
  }) => {
    await page.clock.setFixedTime('2026-12-07T18:30:00Z');
    await page.setViewportSize({ width: 375, height: 760 });
    await openPage(page, '/showtimes');
    const films = page.getByTestId('showtimes').getByRole('listitem');
    const mar = films.filter({ hasText: 'Mar de fondo (2026)' });
    // At 15:30 in Buenos Aires, the screening of 15:00 is gone.
    await expect(mar.getByRole('button')).toContainText('Today, 18:30');

    const days = page.getByRole('group', { name: 'Day' });
    await expect(days.getByRole('button', { name: 'Any day' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await days.getByRole('button', { name: 'Tue 8 Dec' }).click();
    await expect(films).toHaveCount(1);
    await expect(mar.getByRole('button')).toContainText('Cine del Puerto');
    // The dialog opens on the day picked.
    await mar.getByRole('button').click();
    await expect(
      page.getByRole('dialog').getByRole('button', { name: 'Tue 8 Dec' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await noSidewaysScroll(page);
  });

  test('given the page stays open, when a screening starts, then it goes away, from the open film too', async ({
    page,
  }) => {
    await page.clock.install({ time: '2026-12-07T18:30:00Z' });
    await openPage(page, '/showtimes');
    const films = page.getByTestId('showtimes').getByRole('listitem');
    const mar = films.filter({ hasText: 'Mar de fondo (2026)' });
    await expect(mar.getByRole('button')).toContainText('Today, 18:30');
    await mar.getByRole('button').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: '18:30' }).click();
    await expect(dialog).toContainText('Today, 18:30');

    // 18:31 in Buenos Aires: the time and its ticket go, and the next day takes their place.
    await page.clock.fastForward('03:01:00');
    await expect(dialog).not.toContainText('18:30');
    await expect(dialog.getByRole('button', { name: 'Tue 8 Dec' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(dialog.getByRole('button', { name: '21:00' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mar.getByRole('button')).toContainText('Tue 8 Dec, 21:00');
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
