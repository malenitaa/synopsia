import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';
import { openPage } from './open-page.ts';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

const main = (page: Page) => page.locator('main');

test.describe('AC-52 · language, for a browser in Spanish', () => {
  test.use({ locale: 'es-AR' });

  test('given a browser in Spanish, when a page is opened from outside, then it is the Spanish one, and nothing is stored', async ({
    page,
    context,
  }) => {
    await page.goto('/import');
    await expect(page).toHaveURL(/\/es\/import$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Traé tu export de Letterboxd',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });

  test('given the Spanish page, when English is picked, then the same page is in English and the next ones too', async ({
    page,
  }) => {
    await openPage(page, '/es/import');
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/import$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Bring your Letterboxd export',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('link', { name: 'Roll the dice' }).first().click();
    await expect(page).toHaveURL(/\/dice$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Roll the dice');
  });

  test('given the home page in Spanish, when a comparison is run from its links, then every step is in Spanish', async ({
    page,
  }) => {
    await openPage(page, '/');
    await expect(page).toHaveURL(/\/es$/);
    await expect(main(page)).toContainText('Cómo empezar');
    await expect(main(page)).not.toContainText('How to start');

    await page.getByRole('link', { name: 'Comparar con alguien' }).first().click();
    await expect(page).toHaveURL(/\/es\/compare$/);
    await page.waitForLoadState('networkidle');
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
    await expect(page.getByTestId('mine-ready')).toContainText('Tu historial ya está');
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
    await expect(page.getByTestId('theirs-ready')).toBeVisible();

    const section = page.getByTestId('compatibility');
    await expect(section.getByTestId('compatibility-value')).toHaveText(/^\d{1,3}%$/);
    await expect(section).toContainText('Intervalo del 90%:');
    await expect(section).toContainText('Más compatibles que');
    for (const english of ['Your compatibility', 'Where you agree', 'Where you clash', 'Film']) {
      await expect(page.getByRole('heading', { name: english, exact: true })).toHaveCount(0);
    }
    await expect(page.getByRole('heading', { name: 'En qué coinciden' })).toBeVisible();
    // Both rated it four and a half: the table writes it with the comma of the rest of the page.
    await expect(
      page.getByTestId('agree').getByRole('row').filter({ hasText: 'El faro del sur' }),
    ).toHaveText(/4,5\s*4,5/);
  });

  test('given a link with a code, when a browser in Spanish opens it, then the code arrives with it', async ({
    page,
  }) => {
    // Not a code: what matters is that the part after the # survives the change of address.
    await openPage(page, '/compare#code=not-a-code');
    await expect(page).toHaveURL(/\/es\/compare$/);
    await expect(page.getByRole('alert')).toContainText('No pudimos leer ese código');
  });

  test('given a page that does not exist, when it is asked for in Spanish, then our own page says so in Spanish', async ({
    page,
  }) => {
    const response = await page.goto('/es/no-such-page');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esa página no existe');
    await expect(page.getByRole('link', { name: 'Volver a las entradas' })).toHaveAttribute(
      'href',
      '/es',
    );
  });

  test('given an address with two slashes after /es, when it is opened, then the link to English stays on the site', async ({
    page,
    baseURL,
  }) => {
    await page.goto('/es//elsewhere.example/page');
    const english = page.getByRole('link', { name: 'English' });
    await expect(english).toBeVisible();
    expect(await english.evaluate((a) => (a as HTMLAnchorElement).origin)).toBe(baseURL);
  });
});

test.describe('AC-52 · language, for a browser in another language', () => {
  test.use({ locale: 'en-US' });

  test('given a browser in English, when a page is opened, then it is in English, with a way to Spanish', async ({
    page,
    context,
  }) => {
    await openPage(page, '/import');
    await expect(page).toHaveURL(/\/import$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('link', { name: 'Español' }).click();
    await expect(page).toHaveURL(/\/es\/import$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Traé tu export de Letterboxd',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    expect(await context.cookies()).toEqual([]);
  });

  test('given the api, when it is asked for under the Spanish prefix, then there is nothing there', async ({
    request,
  }) => {
    expect((await request.get('/es/api/population')).status()).toBe(404);
    expect((await request.get('/es/health')).status()).toBe(404);
  });
});
