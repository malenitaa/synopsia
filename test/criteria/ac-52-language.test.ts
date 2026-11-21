import { describe, expect, it } from 'vitest';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { pickLocale } from '#ui/i18n/locale.ts';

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
  it('given a browser in Spanish and no choice made, when the page loads, then it is in Spanish', () => {
    expect(pickLocale(undefined, 'es-AR,es;q=0.9,en;q=0.8')).toBe('es');
    expect(pickLocale(undefined, 'es')).toBe('es');
  });

  it('given a browser in any other language, when the page loads, then it is in English', () => {
    expect(pickLocale(undefined, 'en-US,en;q=0.9')).toBe('en');
    expect(pickLocale(undefined, 'pt-BR,pt;q=0.9')).toBe('en');
    expect(pickLocale(undefined, null)).toBe('en');
    expect(pickLocale(undefined, '')).toBe('en');
  });

  it('given several languages with weights, when the page loads, then the heaviest one we have wins', () => {
    expect(pickLocale(undefined, 'en;q=0.3,es;q=0.9')).toBe('es');
    expect(pickLocale(undefined, 'fr,es;q=0.2,en;q=0.8')).toBe('en');
    expect(pickLocale(undefined, 'es;q=0,en;q=0.1')).toBe('en');
  });

  it('given a language chosen with the switch, when the page loads, then the choice wins over the browser', () => {
    expect(pickLocale('es', 'en-US,en;q=0.9')).toBe('es');
    expect(pickLocale('en', 'es-AR')).toBe('en');
    // A cookie with anything else is ignored.
    expect(pickLocale('xx', 'es-AR')).toBe('es');
  });

  it('given the two catalogs, when they are compared, then both have every message and none is empty', () => {
    const english = flatten(en);
    const spanish = flatten(es);
    expect([...spanish.keys()]).toEqual([...english.keys()]);
    for (const [path, text] of [...english, ...spanish]) {
      expect(text.trim(), path).not.toBe('');
    }
  });

  it('given the two catalogs, when they name the site, then it is synopsia and never its first name', () => {
    for (const [path, text] of [...flatten(en), ...flatten(es)]) {
      expect(text.toLowerCase(), path).not.toContain('afinidad');
    }
    expect(en.footer.notAffiliated).toContain('synopsia');
    expect(en.compare.pageTitle).toBe('Compare · synopsia');
    expect(es.privacy.pageTitle).toBe('Privacidad · synopsia');
  });

  it('given a count of one, when a message is built, then it says one film and not one films', () => {
    expect(en.group.person(2, 1)).toBe('Person 2: 1 film on their watchlist');
    expect(en.group.person(2, 3)).toBe('Person 2: 3 films on their watchlist');
    expect(es.group.person(2, 1)).toBe('Persona 2: 1 película en su watchlist');
    expect(es.group.you(3)).toBe('Vos: 3 películas en tu watchlist');
    expect(en.code.historyContents(1, 1, 1)).toContain('(1 film)');
    expect(en.code.historyContents(1, 1, 1)).toContain('1 rating,');
    expect(es.code.historyContents(1, 1, 1)).toContain('1 puntaje,');
  });

  it('given a message that takes values, when it is built in either language, then every value shows up', () => {
    const english = flatten(en);
    const spanish = flatten(es);
    for (const [path, text] of english) {
      const values = text.match(/\bv\d\b/g) ?? [];
      for (const value of values) expect(spanish.get(path), path).toContain(value);
    }
  });
});
