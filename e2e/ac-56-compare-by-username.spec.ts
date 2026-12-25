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

  // The answer to a username, held until the test lets it go.
  async function holdTheRead(page: Page, answer: { status?: number; json: unknown }) {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/letterboxd', async (route) => {
      await held;
      await route.fulfill(answer);
    });
    // Resolves once the page has had the answer and the time to use it.
    return async () => {
      const answered = page.waitForResponse('**/api/letterboxd');
      release();
      await (await answered).finished();
      await page.waitForTimeout(300);
    };
  }

  const answers = [
    { name: 'the profile', answer: { json: theirPage } },
    { name: 'an error', answer: { status: 404, json: { error: 'no-such-profile' } } },
  ];
  const sides = [
    {
      side: 'their',
      label: 'Their Letterboxd username',
      button: 'Read their profile',
      field: 1,
      ready: 'theirs-ready',
    },
    {
      side: 'my',
      label: 'Your Letterboxd username',
      button: 'Read my profile',
      field: 0,
      ready: 'mine-ready',
    },
  ];
  for (const { side, label, button, field, ready } of sides) {
    for (const { name, answer } of answers) {
      test(`given a slow read of ${side} username, when the export comes first and then ${name}, then the export stays`, async ({
        page,
      }) => {
        const letGo = await holdTheRead(page, answer);
        await page.goto('/compare', { waitUntil: 'networkidle' });
        await page.getByLabel(label).fill('someone');
        await page.getByRole('button', { name: button }).click();
        await page.locator('input[accept^=".zip"]').nth(field).setInputFiles(fixtureZip());
        await expect(page.getByTestId(ready)).toContainText('8 watched');

        await letGo();
        await expect(page.getByTestId(ready)).toContainText('8 watched');
        await expect(page.getByRole('alert')).toHaveCount(0);
      });
    }
  }

  test('given a slow read of my username, when I bring my export on another page, then the export stays', async ({
    page,
  }) => {
    const letGo = await holdTheRead(page, { json: theirPage });
    await page.goto('/compare', { waitUntil: 'networkidle' });
    await page.getByLabel('Your Letterboxd username').fill('someone');
    await page.getByRole('button', { name: 'Read my profile' }).click();
    await page.locator('a[href="/import"]').first().click();
    await expect(page).toHaveURL(/\/import$/);
    await page.locator('input[accept^=".zip"]').first().setInputFiles(fixtureZip());
    await expect(page.getByTestId('summary')).toBeVisible();

    await letGo();
    await page.locator('a[href="/compare"]').first().click();
    await expect(page.getByTestId('mine-ready')).toContainText('8 watched');
  });

  test('given two usernames read one after the other, when the first answers late, then the second stays', async ({
    page,
  }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/letterboxd', async (route) => {
      const first = route.request().postDataJSON().username === 'first';
      if (first) await held;
      await route.fulfill({
        json: first ? theirPage : { ...theirPage, films: theirPage.films.slice(0, 1) },
      });
    });
    await page.goto('/compare', { waitUntil: 'networkidle' });
    const field = page.getByLabel('Their Letterboxd username');
    const read = page.getByRole('button', { name: 'Read their profile' });
    await field.fill('first');
    await read.click();
    await field.fill('second');
    await read.click();
    await expect(page.getByTestId('theirs-ready')).toContainText('1 watched');

    const answered = page.waitForResponse('**/api/letterboxd');
    release();
    await (await answered).finished();
    await page.waitForTimeout(300);
    await expect(page.getByTestId('theirs-ready')).toContainText('1 watched');
  });
});
