import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const fixtureZip = () => Buffer.from(zipSync(Object.fromEntries(fixtureFiles())));

/** The same synthetic export, as yours and as the other person's. */
async function compareTheFixtureWithItself(page: Page) {
  // The file input is in the page before it is interactive: wait until the page has loaded.
  await page.goto('/compare', { waitUntil: 'networkidle' });
  const zip = {
    name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
    mimeType: 'application/zip',
    buffer: fixtureZip(),
  };
  await page.locator('input[accept^=".zip"]').first().setInputFiles(zip);
  await expect(page.getByTestId('mine-ready')).toBeVisible();
  await page.locator('input[accept^=".zip"]').first().setInputFiles(zip);
  await expect(page.getByTestId('theirs-ready')).toBeVisible();
}

test.describe('AC-54 · the compatibility is shown', () => {
  test('given two histories, when they are compared, then the page shows the percentage, its interval and where the pair falls among pairs', async ({
    page,
  }) => {
    const population = page.waitForRequest('**/api/population');
    await compareTheFixtureWithItself(page);
    // The population is asked for as a whole: nothing about either history goes with it.
    const asked = await population;
    expect(asked.method()).toBe('GET');
    expect(new URL(asked.url()).search).toBe('');

    const section = page.getByTestId('compatibility');
    await expect(section.getByTestId('compatibility-value')).toHaveText(/^\d{1,3}%$/);
    await expect(section).toContainText('90% interval:');
    await expect(section).toContainText('More compatible than');
    await expect(page.getByTestId('counts')).toBeVisible();
  });

  test('given the population does not respond, when two histories are compared, then the page says the compatibility is not available and shows the rest', async ({
    page,
  }) => {
    await page.route('**/api/population', (route) =>
      route.fulfill({ status: 503, json: { error: 'population-unavailable' } }),
    );
    await compareTheFixtureWithItself(page);
    await expect(page.getByTestId('compatibility')).toContainText('not available');
    await expect(page.getByTestId('compatibility-value')).toHaveCount(0);
    await expect(page.getByTestId('counts')).toBeVisible();
  });

  test('given two histories, when the films where they agree are shown, then the first and the last that have a poster come as stickers, asked of our own server', async ({
    page,
  }) => {
    const hosts = new Set<string>();
    page.on('request', (r) => hosts.add(new URL(r.url()).host));
    // The end-to-end server has no TMDB key: the poster is answered here with a tiny image.
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQAY3Y2wAAAAAElFTkSuQmCC',
      'base64',
    );
    await page.route('**/api/films/*/poster', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: png }),
    );
    await compareTheFixtureWithItself(page);

    const stickers = page.getByTestId('agree').locator('.poster-sticker img');
    await expect(stickers).toHaveCount(2);
    for (const src of await stickers.evaluateAll((imgs) =>
      imgs.map((i) => i.getAttribute('src')),
    )) {
      expect(src).toMatch(/^\/api\/films\/Q90000[1-4]\/poster$/);
    }
    // They are decoration: the film is named in the table next to them.
    await expect(stickers.first()).toHaveAttribute('alt', '');
    await stickers.last().scrollIntoViewIfNeeded();
    await expect(stickers.last()).toBeVisible();
    expect([...hosts]).toEqual([new URL(page.url()).host]);
  });
});
