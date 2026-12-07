import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '#ui/i18n/en.ts';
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

/** The section of the catalog each page takes its title and description from. */
const SECTION: Record<string, { pageTitle: string; metaDescription: string }> = {
  '/': en.home,
  '/code': en.code,
  '/compare': en.compare,
  '/dice': en.dice,
  '/group': en.group,
  '/import': en.import,
  '/privacy': en.privacy,
  '/recommendations': en.recommendations,
  '/showtimes': en.showtimes,
  '/similar': en.similar,
};

describe('AC-59 · search engines', () => {
  it('given the pages of the site, when the sitemap is read, then it lists each of them and nothing else', () => {
    const sitemap = readFileSync('static/sitemap.xml', 'utf8');
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    const expected = pagePaths().map((p) => (p === '/' ? `${SITE_URL}/` : `${SITE_URL}${p}`));
    expect(listed).toEqual(expected.sort());
  });

  it('given robots.txt, when a crawler reads it, then it may crawl the pages, not the api, and finds the sitemap', () => {
    const robots = readFileSync('static/robots.txt', 'utf8');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
    expect(robots).toMatch(new RegExp(`^Sitemap: ${SITE_URL}/sitemap.xml$`, 'm'));
  });

  it('given each page, when its head is built, then it has a title and a description a search result can show whole', () => {
    expect(Object.keys(SECTION).sort()).toEqual(pagePaths());
    const descriptions = new Set<string>();
    for (const [path, { pageTitle, metaDescription }] of Object.entries(SECTION)) {
      expect(pageTitle, path).toContain('synopsia');
      expect(pageTitle.length, path).toBeLessThanOrEqual(60);
      expect(metaDescription.length, path).toBeGreaterThanOrEqual(70);
      expect(metaDescription.length, path).toBeLessThanOrEqual(160);
      descriptions.add(metaDescription);
    }
    // Two pages with the same description look like the same page to a search engine.
    expect(descriptions.size).toBe(Object.keys(SECTION).length);
  });

  it('given each page, when its source is read, then it puts its head through the Seo component', () => {
    for (const path of pagePaths()) {
      const source = readFileSync(join('src/routes', path, '+page.svelte'), 'utf8');
      expect(source, path).toContain('<Seo ');
      expect(source, path).not.toContain('<title>');
    }
  });

  it('given the structured data of the site, when it is read, then it is in English with Spanish names to be found by', () => {
    const data = siteJsonLd();
    expect(data['@type']).toBe('WebApplication');
    expect(data.url).toBe(`${SITE_URL}/`);
    expect(data.inLanguage).toBe('en');
    expect(data.description).toBe(en.home.metaDescription);
    expect(data.alternateName).toMatch(/películas|cine/);
    expect(data.keywords).toMatch(/Letterboxd/);
    expect(data.keywords).toMatch(/compatibilidad/);
    // It goes inside a script tag: no "<" can close it early.
    expect(JSON.stringify(data)).not.toContain('<');
  });
});
