import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const zip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

async function compareTheFixtureWithItself(page: Page) {
  // The file input is in the page before it is interactive: wait until the page has loaded.
  await page.goto('/compare', { waitUntil: 'networkidle' });
  await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
  await expect(page.getByTestId('mine-ready')).toBeVisible();
  await page.locator('input[accept^=".zip"]').first().setInputFiles(zip());
}

test.describe('AC-22 · what two people have in common', () => {
  test('given two histories, when the compatibility is shown, then what they have in common and their favorites side by side come with it, and the table is asked for as a whole', async ({
    page,
  }) => {
    const rarity = page.waitForRequest('**/api/rarity');
    await compareTheFixtureWithItself(page);
    // The table is the same for everyone: the request carries nothing about either history.
    expect(new URL((await rarity).url()).search).toBe('');
    await expect(page.getByTestId('matches')).toContainText('What you have in common');
    await expect(page.getByTestId('side-by-side')).toContainText('Side by side');
  });

  test('given the table does not respond, when two histories are compared, then the compatibility and the rest still show', async ({
    page,
  }) => {
    await page.route('**/api/rarity', (route) =>
      route.fulfill({ status: 503, json: { error: 'rarity-unavailable' } }),
    );
    await compareTheFixtureWithItself(page);
    await expect(page.getByTestId('compatibility-value')).toBeVisible();
    await expect(page.getByTestId('matches')).toBeVisible();
    await expect(page.getByTestId('side-by-side')).toBeVisible();
  });
});

// Three more films of one director, rated above the rest: enough for a director in common.
const withADirectorInCommon = () => {
  const files = fixtureFiles();
  const rows = [
    ['Primera función', 2001, 5],
    ['Segunda función', 2002, 4.5],
    ['Tercera función', 2003, 4.5],
  ] as const;
  const add = (path: string, lines: string[]) => {
    const text = new TextDecoder().decode(files.get(path)).trimEnd();
    files.set(path, new TextEncoder().encode(`${[text, ...lines].join('\n')}\n`));
  };
  add(
    'watched.csv',
    rows.map(([title, year], i) => `2025-07-0${i + 1},${title},${year},https://boxd.it/9fZ${i}`),
  );
  add(
    'ratings.csv',
    rows.map(
      ([title, year, rating], i) =>
        `2025-07-0${i + 1},${title},${year},https://boxd.it/9fZ${i},${rating}`,
    ),
  );
  return {
    name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync(Object.fromEntries(files))),
  };
};

test.describe('AC-22 · the films behind a director in common', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/compare', { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').first().setInputFiles(withADirectorInCommon());
    await expect(page.getByTestId('mine-ready')).toBeVisible();
    await page.locator('input[accept^=".zip"]').first().setInputFiles(withADirectorInCommon());
    await expect(page.getByTestId('matches')).toBeVisible();
  });

  test('given a director in common, when the card is tapped, then it turns to name the films each of you rated above your own average, and a second tap turns it back', async ({
    page,
  }) => {
    const card = page.getByTestId('matches').locator('.people.cards li').first();
    await expect(card).toContainText('Carla Directora');
    await expect(card.locator('.counts')).toBeVisible();
    await expect(card.getByTestId('films-yours')).toBeHidden();

    // A tap anywhere on the card turns it, not only on the words of the button.
    await card.tap({ position: { x: 24, y: 24 } });
    const turn = card.getByRole('button');
    await expect(turn).toHaveAttribute('aria-expanded', 'true');
    for (const side of ['yours', 'theirs']) {
      const list = card.getByTestId(`films-${side}`);
      await expect(list.locator('li')).toHaveCount(3);
      await expect(list).toContainText('First Screening (2001)');
      await expect(list.locator('[translate="no"]')).toHaveCount(3);
    }
    await expect(card.locator('.counts')).toBeHidden();

    await card.tap({ position: { x: 24, y: 24 } });
    await expect(turn).toHaveAttribute('aria-expanded', 'false');
    await expect(card.locator('.counts')).toBeVisible();
    await expect(card.getByTestId('films-yours')).toBeHidden();
  });

  test('given a director in common, when the card is reached with the keyboard, then Enter turns it and the focus stays on the card', async ({
    page,
  }) => {
    const card = page.getByTestId('matches').locator('.people.cards li').first();
    const turn = card.getByRole('button');
    await turn.focus();
    await page.keyboard.press('Enter');
    await expect(turn).toHaveAttribute('aria-expanded', 'true');
    await expect(card.getByTestId('films-theirs')).toBeVisible();
    await expect(turn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(card.getByTestId('films-theirs')).toBeHidden();
  });

  test('given someone who asks for less motion, when the card turns, then nothing is animated', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const card = page.getByTestId('matches').locator('.people.cards li').first();
    await card.getByRole('button').click();
    const animations = await card.evaluate((li) =>
      li.getAnimations({ subtree: true }).map((a) => a.playState),
    );
    expect(animations).toEqual([]);
  });
});
