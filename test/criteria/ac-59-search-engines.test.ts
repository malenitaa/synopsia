import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en, type Messages } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { inLocale, LOCALES } from '#ui/i18n/locale.ts';
import { SITE_URL, siteJsonLd } from '#ui/seo.ts';

/** Every page the site serves, as its path: the folders under src/routes with a +page.svelte. */
function pagePaths(dir = 'src/routes', path = ''): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === '+page.svelte') out.push(path || '/');
    if (entry.isDirectory()) out.push(...pagePaths(join(dir, entry.name), `${path}/${entry.name}`));
  }
  return out.sort();
}

/** The section of a catalog each page takes its title and description from. */
const sections = (t: Messages): Record<string, { pageTitle: string; metaDescription: string }> => ({
  '/': t.home,
  '/code': t.code,
  '/compare': t.compare,
  '/dice': t.dice,
  '/group': t.group,
  '/import': t.import,
  '/privacy': t.privacy,
  '/recommendations': t.recommendations,
  '/showtimes': t.showtimes,
  '/similar': t.similar,
});

describe('AC-59 · search engines', () => {
  it('given the pages of the site, when the sitemap is read, then it lists each of them in each language, and nothing else', () => {
    const sitemap = readFileSync('static/sitemap.xml', 'utf8');
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    const address = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);
    const expected = pagePaths().flatMap((p) => LOCALES.map((l) => address(inLocale(p, l))));
    expect(listed).toEqual(expected.sort());
  });

  it('given a page in the sitemap, when its entry is read, then it names the same page in each language and the one for any other', () => {
    const sitemap = readFileSync('static/sitemap.xml', 'utf8');
    const entries = [...sitemap.matchAll(/<url>(.+?)<\/url>/gs)].map((m) => m[1] ?? '');
    expect(entries).toHaveLength(2 * pagePaths().length);
    for (const entry of entries) {
      const alternates = Object.fromEntries(
        [...entry.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]),
      );
      const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1] ?? '';
      const page = inLocale(new URL(loc).pathname, 'en');
      expect(alternates, loc).toEqual({
        en: `${SITE_URL}${page}`,
        es: `${SITE_URL}${inLocale(page, 'es')}`,
        'x-default': `${SITE_URL}${page}`,
      });
    }
  });

  it('given robots.txt, when a crawler reads it, then it may crawl the pages, not the api, and finds the sitemap', () => {
    const robots = readFileSync('static/robots.txt', 'utf8');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
    expect(robots).toMatch(new RegExp(`^Sitemap: ${SITE_URL}/sitemap.xml$`, 'm'));
  });

  it('given each page, when its head is built, then it has a title and a description a search result can show whole, in each language', () => {
    const descriptions = new Set<string>();
    for (const catalog of [en, es]) {
      const section = sections(catalog);
      expect(Object.keys(section).sort()).toEqual(pagePaths());
      for (const [path, { pageTitle, metaDescription }] of Object.entries(section)) {
        expect(pageTitle, path).toContain('synopsia');
        expect(pageTitle.length, path).toBeLessThanOrEqual(60);
        expect(metaDescription.length, path).toBeGreaterThanOrEqual(70);
        expect(metaDescription.length, path).toBeLessThanOrEqual(160);
        descriptions.add(metaDescription);
      }
    }
    // Two pages with the same description look like the same page to a search engine.
    expect(descriptions.size).toBe(2 * pagePaths().length);
  });

  it('given each page, when its source is read, then it puts its head through the Seo component', () => {
    for (const path of pagePaths()) {
      const source = readFileSync(join('src/routes', path, '+page.svelte'), 'utf8');
      expect(source, path).toContain('<Seo ');
      expect(source, path).not.toContain('<title>');
    }
  });

  it('given the structured data of the site, when it is read, then it is in the language of the page and points to that page', () => {
    const data = siteJsonLd('en');
    expect(data['@type']).toBe('WebApplication');
    expect(data.url).toBe(`${SITE_URL}/`);
    expect(data.inLanguage).toBe('en');
    expect(data.description).toBe(en.home.metaDescription);
    expect(data.keywords).toMatch(/Letterboxd/);

    const spanish = siteJsonLd('es');
    expect(spanish.url).toBe(`${SITE_URL}/es`);
    expect(spanish.inLanguage).toBe('es');
    expect(spanish.description).toBe(es.home.metaDescription);
    expect(spanish.keywords).toMatch(/compatibilidad/);
    // It goes inside a script tag: no "<" can close it early.
    expect(JSON.stringify(data)).not.toContain('<');
    expect(JSON.stringify(spanish)).not.toContain('<');
  });
});
