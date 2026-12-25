import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

// Films the catalog of the tests does not know, so no other film of the page brings a poster.
const rated = (rating: (i: number) => number) => {
  const rows = Array.from(
    { length: 600 },
    (_, i) => `2026-01-01,Made Up ${i},2000,https://boxd.it/m${i}`,
  );
  const csv = (header: string, lines: string[]) => Buffer.from([header, ...lines].join('\n'));
  return {
    name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(
      zipSync({
        ...Object.fromEntries(fixtureFiles()),
        'watched.csv': csv('Date,Name,Year,Letterboxd URI', rows),
        'ratings.csv': csv(
          'Date,Name,Year,Letterboxd URI,Rating',
          rows.map((row, i) => `${row},${rating(i)}`),
        ),
      }),
    ),
  };
};

test.describe('AC-57 · a film pair that matches the compatibility', () => {
  test('given two histories, when the compatibility is shown, then a film pair, or why there is none yet, comes with it', async ({
    page,
  }) => {
    // The file input is in the page before it is interactive: wait until the page has loaded.
    await page.goto('/compare', { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
    await expect(page.getByTestId('mine-ready')).toBeVisible();
    await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());

    const pair = page.getByTestId('compatibility').getByTestId('film-pair');
    await expect(pair).toContainText('As a film pair');
    await expect(pair).toContainText(/ · .+ \(\d{4}\) · |Too soon/);
  });

  // Two people who agree on every film and two who never do get different pairs. What the browser
  // asks for has to be the same, or the address of an image would say which pair it was.
  test('given two comparisons with different pairs, when each is shown, then the browser asks for the same images', async ({
    page,
  }) => {
    const asked: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'image') asked.push(new URL(r.url()).pathname);
    });

    const compare = async (theirs: (i: number) => number) => {
      await page.goto('/compare', { waitUntil: 'networkidle' });
      asked.length = 0;
      await page
        .locator('input[accept^=".zip"]')
        .first()
        .setInputFiles(rated((i) => (i % 2 ? 5 : 1)));
      await expect(page.getByTestId('mine-ready')).toBeVisible();
      await page.locator('input[accept^=".zip"]').first().setInputFiles(rated(theirs));
      const lines = page.getByTestId('film-pair').locator('.pair-line:visible');
      await expect(lines).toHaveCount(1);
      await lines.scrollIntoViewIfNeeded();
      await expect(lines.locator('img')).toHaveJSProperty('naturalWidth', 342);
      await page.waitForLoadState('networkidle');
      return { text: await lines.textContent(), images: asked.toSorted() };
    };

    const agree = await compare((i) => (i % 2 ? 5 : 1));
    const clash = await compare((i) => (i % 2 ? 1 : 5));
    expect(agree.text).toContain('The Lord of the Rings');
    expect(clash.text).toContain('The War of the Roses');
    expect(agree.images).toEqual(clash.images);
    expect(agree.images).toEqual(
      ['eitherWay', 'enemies', 'friends', 'inseparable', 'rivals'].map((b) => `/pairs/${b}.jpg`),
    );
  });
});
