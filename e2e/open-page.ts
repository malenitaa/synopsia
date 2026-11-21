import type { Page } from '@playwright/test';

/**
 * Opens a page and waits until nothing is loading. The file inputs are in the page the server
 * sends, before the app is listening to them: a file set too soon, on a busy machine, is never
 * read.
 */
export async function openPage(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: 'networkidle' });
}
