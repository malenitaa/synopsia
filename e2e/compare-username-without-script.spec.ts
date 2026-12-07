import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('given the page script has not run, when a username is sent, then it never ends up in the address', async ({
  page,
}) => {
  await page.goto('/compare');
  const field = page.getByLabel('Their Letterboxd username');
  await field.fill('synthetic_user');
  await field.press('Enter');
  await page.waitForLoadState();
  expect(page.url()).not.toContain('synthetic_user');
});
