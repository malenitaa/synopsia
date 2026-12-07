import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const fixtureZip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

// The other person's public profile, as synopsia's own endpoint would return it after reading
// Letterboxd. Films that are in the synthetic test catalog, so the comparison has something.
const theirPage = {
  films: [
    { title: 'Suspiro', year: 2018, rating: 5, liked: true },
    { title: 'Coffee with Rain', year: 2015, rating: 4, liked: false },
  ],
  lastPage: 1,
};

async function bringMine(page: Page) {
  await page.goto('/compare', { waitUntil: 'networkidle' });
  await page.locator('input[accept^=".zip"]').first().setInputFiles(fixtureZip());
  await expect(page.getByTestId('mine-ready')).toBeVisible();
}

test.describe('AC-56 · compare by Letterboxd username', () => {
  test('given the other person has not sent their export, when I give their Letterboxd username, then their public profile is read and the comparison appears', async ({
    page,
  }) => {
    const asked: string[] = [];
    await page.route('**/api/letterboxd', (route) => {
      asked.push(
        `${route.request().method()} ${new URL(route.request().url()).pathname} ${route.request().postData()}`,
      );
      return route.fulfill({ json: theirPage });
    });
    await bringMine(page);

    await page.getByLabel('Their Letterboxd username').fill('cinephile');
    await page.getByRole('button', { name: 'Read their profile' }).click();

    await expect(page.getByTestId('theirs-ready')).toBeVisible();
    await expect(page.getByTestId('compatibility-value')).toBeVisible();
    // Only the username and page reach our server; the request carries nothing else.
    expect(asked[0]).toBe('POST /api/letterboxd {"username":"cinephile","page":1}');
  });

  test('given I have not brought my export, when I give my own Letterboxd username, then my public profile is read and I can compare', async ({
    page,
  }) => {
    await page.route('**/api/letterboxd', (route) => route.fulfill({ json: theirPage }));
    await page.goto('/compare', { waitUntil: 'networkidle' });

    await page.getByLabel('Your Letterboxd username').fill('your_username');
    await page.getByRole('button', { name: 'Read my profile' }).click();
    await expect(page.getByTestId('mine-ready')).toBeVisible();

    await page.getByLabel('Their Letterboxd username').fill('cinephile');
    await page.getByRole('button', { name: 'Read their profile' }).click();
    await expect(page.getByTestId('compatibility-value')).toBeVisible();
  });

  test('given a username with no such profile, when I give it, then it says so and the rest keeps working', async ({
    page,
  }) => {
    await page.route('**/api/letterboxd', (route) =>
      route.fulfill({ status: 404, json: { error: 'no-such-profile' } }),
    );
    await bringMine(page);
    await page.getByLabel('Their Letterboxd username').fill('ghost_user');
    await page.getByRole('button', { name: 'Read their profile' }).click();
    await expect(page.getByRole('alert')).toContainText('no Letterboxd profile');
  });
});
