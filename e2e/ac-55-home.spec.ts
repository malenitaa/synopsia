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
    // The name is in the header; the page opens with the line of the ticket on top of the stack.
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveText('synopsia');
    const heading = home.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText(/Two tastes\.\s*One ticket\./);

    // The stack has a ticket per tool: picking another one brings it to the front, with its
    // own line and its own way in.
    const stack = home.getByTestId('tickets');
    await expect(stack.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/compare');
    // Only the tilted top edge of a ticket behind shows, so it is picked with the keyboard.
    await stack.getByRole('button', { name: 'Pick as a group' }).press('Enter');
    await expect(heading).toHaveText(/Whose taste\s*picks tonight\?/);
    await expect(stack.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/group');
    await expect(stack.getByRole('button', { name: 'Compare with someone' })).toBeVisible();

    // Tearing the stub shows what is under it.
    await stack.getByRole('button', { name: 'Tear to see' }).click();
    await expect(stack.getByTestId('front')).toHaveClass(/torn/);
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
