import { expect, type Page, test } from '@playwright/test';
import { zipSync } from 'fflate';
import { fixtureFiles } from '../test/fakes/fixture-export.ts';

const fixtureZip = () => ({
  name: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(zipSync(Object.fromEntries(fixtureFiles()))),
});

async function expectNoSidewaysScroll(page: Page, where: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, where).toBeLessThanOrEqual(0);
}

test.describe('AC-34 · mobile first', () => {
  test('given a 375 px phone, when the full flow is done, then there is no horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    for (const path of ['/', '/dice', '/code', '/group', '/similar', '/privacy']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      await expectNoSidewaysScroll(page, path);
    }

    // The flow with an export: bring it, compare it and ask for recommendations.
    await page.goto('/compare', { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').first().setInputFiles(fixtureZip());
    await expect(page.getByTestId('mine-ready')).toBeVisible();
    await page.locator('input[accept^=".zip"]').first().setInputFiles(fixtureZip());
    await expect(page.getByTestId('compatibility-value')).toBeVisible();
    await expectNoSidewaysScroll(page, '/compare with a result');

    await page.getByRole('link', { name: 'Recommendations' }).first().click();
    await expect(page.getByTestId('recommendations')).toBeVisible();
    await expectNoSidewaysScroll(page, '/recommendations with a result');

    // The import page shows its summary for the export brought on it.
    await page.goto('/import', { waitUntil: 'networkidle' });
    await page.locator('input[accept^=".zip"]').setInputFiles(fixtureZip());
    await expect(page.getByTestId('summary')).toBeVisible();
    await expectNoSidewaysScroll(page, '/import with a result');
  });

  test('given any page, when it loads, then the typefaces come from the site itself and nothing is asked of another host', async ({
    page,
  }) => {
    const hosts = new Set<string>();
    page.on('request', (r) => hosts.add(new URL(r.url()).host));
    await page.goto('/', { waitUntil: 'networkidle' });
    expect([...hosts]).toEqual([new URL(page.url()).host]);
    const title = await page
      .getByRole('heading', { level: 1 })
      .evaluate((el) => getComputedStyle(el).fontFamily);
    expect(title).toContain('League Gothic');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check("40px 'League Gothic'"))).toBe(true);
  });
});
