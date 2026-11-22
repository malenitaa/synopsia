import { expect, test } from '@playwright/test';

test.describe('AC-58 · search engines', () => {
  test('given a crawler that does not run scripts, when it asks for the home page, then the head says what the site is', async ({
    request,
  }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain('<link rel="canonical" href="https://synopsia.vercel.app/"');
    expect(html).toMatch(/<meta name="description" content="Compare your film taste/);
    expect(html).toContain('<meta property="og:title" content="synopsia · Film taste tools');
    const ld = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    expect(JSON.parse(ld ?? 'null')).toMatchObject({ '@type': 'WebApplication', inLanguage: 'en' });
  });

  test('given a page opened with a query, when its head is read, then the canonical address drops the query', async ({
    page,
  }) => {
    await page.goto('/compare?username=someone');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://synopsia.vercel.app/compare',
    );
    // Only the home page carries the structured data of the site.
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  });

  test('given a crawler, when it asks for robots.txt and the sitemap, then both are served', async ({
    request,
  }) => {
    expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /api/');
    expect(await (await request.get('/sitemap.xml')).text()).toContain(
      '<loc>https://synopsia.vercel.app/compare</loc>',
    );
  });
});
