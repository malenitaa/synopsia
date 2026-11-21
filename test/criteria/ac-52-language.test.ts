import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { en } from '#ui/i18n/en.ts';

/** Every message of a catalog as "path → text", calling the ones that take values with samples. */
function flatten(node: unknown, path = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof node === 'string') out.set(path, node);
  else if (typeof node === 'function') {
    out.set(path, String(node(...Array.from({ length: node.length }, (_, i) => `v${i}`))));
  } else if (typeof node === 'object' && node !== null) {
    for (const [key, value] of Object.entries(node)) {
      for (const [p, text] of flatten(value, path ? `${path}.${key}` : key)) out.set(p, text);
    }
  }
  return out;
}

describe('AC-52 · language', () => {
  it('given the site, when its catalogs are listed, then English is the only one', () => {
    expect(readdirSync('src/ui/i18n').filter((f) => /^[a-z]{2}\.ts$/.test(f))).toEqual(['en.ts']);
    expect(existsSync('src/ui/i18n/locale.ts')).toBe(false);
  });

  it('given the catalog, when it is read, then no message is empty', () => {
    for (const [path, text] of flatten(en)) expect(text.trim(), path).not.toBe('');
  });

  it('given the catalog, when it names the site, then it is synopsia and never its first name', () => {
    for (const [path, text] of flatten(en)) {
      expect(text.toLowerCase(), path).not.toContain('afinidad');
    }
    expect(en.footer.notAffiliated).toContain('synopsia');
    expect(en.compare.pageTitle).toBe('Compare · synopsia');
  });

  it('given a count of one, when a message is built, then it says one film and not one films', () => {
    expect(en.group.person(2, 1)).toBe('Person 2: 1 film on their watchlist');
    expect(en.group.person(2, 3)).toBe('Person 2: 3 films on their watchlist');
    expect(en.code.historyContents(1, 1, 1)).toContain('(1 film)');
    expect(en.code.historyContents(1, 1, 1)).toContain('1 rating,');
  });
});
