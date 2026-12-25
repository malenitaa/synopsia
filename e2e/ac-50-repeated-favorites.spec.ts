import { expect, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { openPage } from './open-page.ts';

type Row = [title: string, year: number, rating: number];

/** A synthetic Letterboxd export: each row is a film of its own, with its own address. */
const exportOf = (rows: Row[]) => {
  const csv = (header: string, line: (row: Row, i: number) => string) =>
    new TextEncoder().encode([header, ...rows.map(line)].join('\n'));
  const film = ([title, year]: Row, i: number) =>
    `2025-01-01,${title},${year},https://boxd.it/x${i}`;
  return {
    name: 'letterboxd-someone.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(
      zipSync({
        'watched.csv': csv('Date,Name,Year,Letterboxd URI', film),
        'ratings.csv': csv(
          'Date,Name,Year,Letterboxd URI,Rating',
          (row, i) => `${film(row, i)},${row[2]}`,
        ),
      }),
    ),
  };
};

test.describe('AC-50 · favorites of one the other has not seen', () => {
  for (const { what, title, films, listed, posters } of [
    {
      what: 'two films with the same title and year',
      title: 'Home',
      films: [
        ['Home', 2008, 5],
        ['Home', 2008, 5],
      ],
      listed: ['Home (2008)'],
      posters: 0,
    },
    {
      what: 'two films the catalog recognizes as the same one',
      title: 'Suspiro',
      films: [
        ['Suspiro', 2018, 5],
        ['Suspiro', 2019, 5],
      ],
      listed: ['Suspiro (2018)', 'Suspiro (2019)'],
      posters: 1,
    },
  ] satisfies { what: string; title: string; films: Row[]; listed: string[]; posters: number }[])
    test(`given ${what} among the favorites, when two people are compared, then the comparison comes out with none repeated`, async ({
      page,
    }) => {
      await page.route('**/api/films/*/poster', (route) =>
        route.fulfill({ path: 'static/pairs/friends.jpg' }),
      );
      await openPage(page, '/compare');
      const file = page.locator('input[accept^=".zip"]').first();
      await file.setInputFiles(exportOf([...films, ['Bad One', 2001, 1]]));
      await expect(page.getByTestId('mine-ready')).toBeVisible();
      await file.setInputFiles(
        exportOf([
          ['Other One', 2001, 5],
          ['Other Two', 2001, 1],
        ]),
      );
      await expect(page.getByTestId('compatibility-value')).toBeVisible();
      const mine = page
        .locator('section', { has: page.locator('.favorites') })
        .filter({ hasText: title });
      await expect(mine.locator('.favorites li > span[translate="no"]')).toHaveText(listed);
      await expect(mine.locator('.poster-row > *')).toHaveCount(posters);
    });
});
