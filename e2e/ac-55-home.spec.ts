import { expect, test } from '@playwright/test';

const TOOLS = [
  ['Roll the dice', '/dice'],
  ['Compare with someone', '/compare'],
  ['Build my profile code', '/code'],
  ['Pick as a group', '/group'],
  ['Watch next', '/recommendations'],
  ['Similar films', '/similar'],
  ['Showtimes', '/showtimes'],
] as const;

test.describe('AC-55 · the home page says what the site is', () => {
  test('given someone who opens the home page, when it loads, then they read what it is, how to start and what each tool does', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const home = page.getByTestId('home');
    // The name is in the header; the page opens with the line of the ticket on top of the stack.
    await expect(page.getByRole('banner').getByRole('link').first()).toHaveText('synopsia');
    // The tools are the tickets here, so the header keeps only the way in.
    const header = page.getByRole('banner').getByRole('navigation');
    await expect(header.getByRole('link', { name: 'Bring my export' })).toBeVisible();
    await expect(header.getByRole('link')).toHaveCount(1);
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
    // The showtimes have their ticket too.
    await stack.getByRole('button', { name: 'Showtimes' }).press('Enter');
    await expect(stack.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/showtimes');
    await stack.getByRole('button', { name: 'Pick as a group' }).press('Enter');

    // The stub does not tear under the mouse: it takes a press, and another one puts it back.
    const front = stack.getByTestId('front');
    const stub = stack.getByRole('button', { name: 'Tear to see' });
    await front.hover();
    await expect(front).not.toHaveClass(/torn/);
    await expect(stub).toHaveCSS('transform', 'none');
    await stub.press('Enter');
    await expect(front).toHaveClass(/torn/);
    await expect(stub).not.toHaveCSS('transform', 'none');
    await stub.press('Enter');
    await expect(front).not.toHaveClass(/torn/);

    // Or it is pulled off: dragged far enough it stays torn, where it was dropped.
    const box = await stub.boundingBox();
    if (!box) throw new Error('the stub has no box');
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y + 60, { steps: 4 });
    await page.mouse.move(from.x + 70, from.y + 110, { steps: 4 });
    await page.mouse.up();
    await expect(front).toHaveClass(/torn/);
    const dropped = await stub.boundingBox();
    expect((dropped?.y ?? 0) - box.y).toBeGreaterThan(60);
    await expect(home).toContainText('your own export');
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

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, viewport: { width: 375, height: 700 } });

    test('given a phone, when the stub is tapped, then it tears and stays by its ticket', async ({
      page,
    }) => {
      await page.goto('/', { waitUntil: 'networkidle' });
      const stack = page.getByTestId('tickets');
      const front = stack.getByTestId('front');
      const stub = stack.getByRole('button', { name: 'Tear to see' });
      // A finger on the stub scrolls the page as anywhere else; a tap tears it.
      await expect(stub).not.toHaveCSS('touch-action', 'none');
      await stub.tap();
      await expect(front).toHaveClass(/torn/);
      await expect(stub).not.toHaveCSS('transform', 'none');
      // It lies just under its ticket, within the width of the stack, and leaves the way in
      // it hid uncovered.
      await page.waitForTimeout(900);
      const ticket = await front.boundingBox();
      const fallen = await stub.boundingBox();
      if (!ticket || !fallen) throw new Error('no box');
      expect(fallen.x).toBeGreaterThanOrEqual(ticket.x - 24);
      expect(fallen.x + fallen.width).toBeLessThanOrEqual(ticket.x + ticket.width + 24);
      expect(fallen.y + fallen.height).toBeLessThan(ticket.y + 1.7 * ticket.height);
      await stack.getByRole('link', { name: 'Open' }).click({ trial: true });
      await stub.tap();
      await expect(front).not.toHaveClass(/torn/);
    });
  });

  for (const path of ['/', '/es']) {
    for (const width of [375, 1280]) {
      test(`given ${path} at ${width} px, when each ticket is brought to the front, then they are all as tall, so the page below does not move`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path, { waitUntil: 'networkidle' });
        const stack = page.getByTestId('tickets');
        const front = stack.getByTestId('front');
        const names = await stack.locator('.peek span').allTextContents();
        expect(names).toHaveLength(TOOLS.length - 1);
        const height = await front.evaluate((el: HTMLElement) => el.offsetHeight);
        for (const name of names) {
          await stack.getByRole('button', { name }).press('Enter');
          await expect(front.locator('.name')).toHaveText(name);
          expect(await front.evaluate((el: HTMLElement) => el.offsetHeight), name).toBe(height);
        }
      });
    }
  }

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

  test('given a wide screen, when the home page loads, then the header lists every tool, so none is a scroll away', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const header = page.getByRole('banner').getByRole('navigation');
    await expect(header.getByRole('link', { name: 'Bring my export' })).toBeVisible();
    for (const [name, href] of TOOLS) {
      await expect(header.getByRole('link', { name })).toHaveAttribute('href', href);
      await expect(header.getByRole('link', { name })).toBeVisible();
    }
  });
});
