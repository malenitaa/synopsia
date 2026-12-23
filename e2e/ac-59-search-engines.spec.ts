import { expect, test } from '@playwright/test';

test.describe('AC-59 · search engines', () => {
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

  test('given a crawler, when it asks for a page in each language, then each names itself, the other and the one for any other language', async ({
    request,
  }) => {
    const english = await (await request.get('/compare')).text();
    const spanish = await (await request.get('/es/compare')).text();
    expect(english).toContain('<html lang="en">');
    expect(spanish).toContain('<html lang="es">');
    expect(english).toContain('<link rel="canonical" href="https://synopsia.vercel.app/compare"');
    expect(spanish).toContain(
      '<link rel="canonical" href="https://synopsia.vercel.app/es/compare"',
    );
    for (const html of [english, spanish]) {
      expect(html).toContain(
        '<link rel="alternate" hreflang="en" href="https://synopsia.vercel.app/compare"',
      );
      expect(html).toContain(
        '<link rel="alternate" hreflang="es" href="https://synopsia.vercel.app/es/compare"',
      );
      expect(html).toContain(
        '<link rel="alternate" hreflang="x-default" href="https://synopsia.vercel.app/compare"',
      );
    }
    expect(spanish).toContain(
      '<title>Compatibilidad en Letterboxd: compará gustos · synopsia</title>',
    );
    expect(spanish).toContain('<meta property="og:locale" content="es_AR"');
    expect(english).toContain('<meta property="og:locale" content="en_US"');
  });

  test('given a crawler that says no language, when it asks for the Spanish home page, then its structured data is in Spanish', async ({
    request,
  }) => {
    const html = await (await request.get('/es')).text();
    const ld = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    expect(JSON.parse(ld ?? 'null')).toMatchObject({
      inLanguage: 'es',
      url: 'https://synopsia.vercel.app/es',
    });
  });

  test('given a crawler, when it asks for robots.txt and the sitemap, then both are served', async ({
    request,
  }) => {
    expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /api/');
    expect(await (await request.get('/sitemap.xml')).text()).toContain(
      '<loc>https://synopsia.vercel.app/es/compare</loc>',
    );
  });

  test('given a link shared somewhere, when its preview is built, then it has a large image in the language of the page, and the image is served', async ({
    request,
  }) => {
    for (const [path, locale] of [
      ['/', 'en'],
      ['/es/compare', 'es'],
    ] as const) {
      const html = await (await request.get(path)).text();
      const image = `https://synopsia.vercel.app/share/${locale}.png`;
      expect(html).toContain(`<meta property="og:image" content="${image}"`);
      expect(html).toContain('<meta property="og:image:width" content="1200"');
      expect(html).toContain('<meta property="og:image:height" content="630"');
      expect(html).toMatch(/<meta property="og:image:alt" content="[^"]*synopsia/);
      expect(html).toContain('<meta name="twitter:card" content="summary_large_image"');
      expect(html).toContain(`<meta name="twitter:image" content="${image}"`);
      const served = await request.get(`/share/${locale}.png`);
      expect(served.status()).toBe(200);
      expect(served.headers()['content-type']).toBe('image/png');
    }
  });

  test('given the home page in each language, when a search engine looks for the name of the site, then the structured data names it', async ({
    request,
  }) => {
    for (const path of ['/', '/es']) {
      const html = await (await request.get(path)).text();
      const data = [...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)].map(
        (m) => JSON.parse(m[1] ?? 'null'),
      );
      expect(data, path).toContainEqual(
        expect.objectContaining({
          '@type': 'WebSite',
          name: 'synopsia',
          url: 'https://synopsia.vercel.app/',
        }),
      );
    }
  });
});
