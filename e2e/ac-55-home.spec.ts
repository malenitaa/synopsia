import { expect, test } from '@playwright/test';

const TOOLS = [
  ['Roll the dice', '/dice'],
  ['Compare with someone', '/compare'],
  ['Build my profile code', '/code'],
  ['Pick as a group', '/group'],
  ['Recommendations', '/recommendations'],
  ['Similar films', '/similar'],
] as const;

test.describe('AC-55 · the home page says what the site is', () => {
  test('given someone who opens the home page, when it loads, then they read what it is, how to start and what each tool does', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const home = page.getByTestId('home');
    // The name is in the header; the page opens with what the site is for, in huge letters.
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveText('synopsia');
    await expect(home.getByRole('heading', { level: 1 })).toHaveText(/Compare\s*Taste/);
    await expect(home).toContainText('your own Letterboxd export');
    await expect(home).toContainText('never uploaded');

    // How to start: three steps and a way in.
    await expect(home.getByTestId('steps').getByRole('listitem')).toHaveCount(3);
    await expect(home.getByRole('link', { name: 'Bring my export' })).toHaveAttribute(
      'href',
      '/import',
    );

    // Every tool, with a line that says what it does.
    const tools = home.getByTestId('tools').getByRole('listitem');
    await expect(tools).toHaveCount(TOOLS.length);
    for (const [name, href] of TOOLS) {
      const item = tools.filter({ has: page.getByRole('link', { name }) });
      await expect(item.getByRole('link', { name })).toHaveAttribute('href', href);
      expect(((await item.textContent()) ?? '').length).toBeGreaterThan(name.length + 20);
    }

    await page.getByRole('button', { name: 'ES' }).click();
    await expect(home).toContainText('tu propio export de Letterboxd');
    await expect(home.getByRole('link', { name: 'Traer mi export' })).toBeVisible();
  });

  test('given a 375 px phone, when the home page loads, then there is no horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
