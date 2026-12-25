import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

function exportWithRatings(mode: 'same' | 'none') {
  const files = fixtureFiles();
  files.delete('likes/films.csv');
  if (mode === 'none') files.delete('ratings.csv');
  else {
    const ratings = new TextDecoder().decode(files.get('ratings.csv'));
    files.set('ratings.csv', new TextEncoder().encode(ratings.replace(/,[\d.]+\r?$/gm, ',4')));
  }
  return zipFiles(files);
}

function zipFiles(files: Map<string, Uint8Array>) {
  return {
    name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync(Object.fromEntries(files))),
  };
}

async function bringExport(page: Page, prefix: string, mode: 'same' | 'none') {
  await page.goto(`${prefix}/import`, { waitUntil: 'networkidle' });
  await page.locator('input[accept^=".zip"]').setInputFiles(exportWithRatings(mode));
  await expect(page.getByTestId('summary')).toBeVisible();
}

for (const language of [
  {
    prefix: '',
    recommendations: 'Watch next',
    showtimes: 'Showtimes',
    compare: 'Compare with someone',
    noRatings: 'Your ratings are all the same',
    noRanges: 'no star ranges',
    favorites: 'No unseen favorites',
  },
  {
    prefix: '/es',
    recommendations: 'Qué ver después',
    showtimes: 'Cartelera',
    compare: 'Comparar con alguien',
    noRatings: 'Tus puntajes son todos iguales',
    noRanges: 'no se pueden mostrar rangos',
    favorites: 'No hay favoritas sin ver',
  },
]) {
  for (const mode of ['same', 'none'] as const) {
    test(`explains missing star ranges for ${mode} ratings in ${language.prefix || 'English'}`, async ({
      page,
    }) => {
      await page.clock.setFixedTime('2026-12-07T13:00:00Z');
      await bringExport(page, language.prefix, mode);
      await page.getByRole('link', { name: language.recommendations, exact: true }).first().click();
      await expect(page.getByTestId('recommendations')).toBeVisible();
      await expect(page.getByText(language.noRatings)).toBeVisible();
      await page.getByRole('link', { name: language.showtimes, exact: true }).click();
      await expect(page.getByTestId('showtimes-ranked')).toBeVisible();
      await expect(page.getByText(language.noRanges)).toBeVisible();
    });

    test(`explains empty favorites for ${mode} ratings in ${language.prefix || 'English'}`, async ({
      page,
    }) => {
      await bringExport(page, language.prefix, mode);
      await page.getByRole('link', { name: language.compare, exact: true }).click();
      await expect(page.getByTestId('mine-ready')).toBeVisible();
      await page.locator('input[accept^=".zip"]').first().setInputFiles(exportWithRatings(mode));
      await expect(page.getByTestId('theirs-ready')).toBeVisible();
      await expect(page.getByTestId('my-favorites')).toContainText(language.favorites);
      await expect(page.getByTestId('their-favorites')).toContainText(language.favorites);
      await expect(page.getByTestId('side-by-side')).toBeVisible();
      await expect(page.getByTestId('bridge')).toHaveCount(0);
    });
  }
}

for (const language of [
  { prefix: '', bridge: 'No bridge film to suggest for you yet.' },
  { prefix: '/es', bridge: 'No hay una película puente para sugerirte todavía.' },
]) {
  test(`explains the missing side of a bridge in ${language.prefix || 'English'}`, async ({
    page,
  }) => {
    const theirs = new Map(
      [...fixtureFiles()].map(([path, bytes]) => {
        const lines = new TextDecoder().decode(bytes).split('\n');
        const kept = lines.filter(
          (line) =>
            !['El faro del sur', 'Ñandú en la ciudad'].some((title) => line.includes(title)),
        );
        return [path, new TextEncoder().encode(kept.join('\n'))] as const;
      }),
    );
    await page.goto(`${language.prefix}/compare`, { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zipFiles(fixtureFiles()));
    await expect(page.getByTestId('mine-ready')).toBeVisible();
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zipFiles(theirs));
    await expect(page.getByTestId('theirs-ready')).toBeVisible();
    await expect(page.getByTestId('bridge')).toContainText(language.bridge);
  });
}
