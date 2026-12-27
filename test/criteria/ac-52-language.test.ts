import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { inLocale, localeOf, preferredLocale, withoutLocale } from '#ui/i18n/locale.ts';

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

/** Every message that takes values, as "path → how many". */
function arities(node: unknown, path = ''): Map<string, number> {
  const out = new Map<string, number>();
  if (typeof node === 'function') out.set(path, node.length);
  else if (typeof node === 'object' && node !== null) {
    for (const [key, value] of Object.entries(node)) {
      for (const [p, n] of arities(value, path ? `${path}.${key}` : key)) out.set(p, n);
    }
  }
  return out;
}

/** Every message that takes values, as "path → what it says with `n` in the place of each". */
function saidWith(n: number, node: unknown, path = ''): [string, string][] {
  if (typeof node === 'function') {
    return [[path, String(node(...Array.from({ length: Math.max(1, node.length) }, () => n)))]];
  }
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    saidWith(n, value, path ? `${path}.${key}` : key),
  );
}

// The messages whose values are not a count that can pass a thousand: a name, a file, a row, a
// status, a version, stars, or the people of a group, who are six at most.
const NOT_COUNTS = new Set([
  'error.kicker',
  'import.errors.unreadableFile',
  'import.errors.missingColumns',
  'import.errors.invalidValue',
  'import.errors.imdbMissingColumns',
  'import.errors.imdbInvalidValue',
  'import.errors.missingFiles',
  'dice.directedBy',
  'dice.posterAlt',
  'similar.whereToWatchLabel',
  'similar.tag',
  'similar.shared',
  'recommendations.predicted',
  'showtimes.creditAfter',
  'showtimes.range',
  'showtimes.estimate',
  'showtimes.everywhere',
  'showtimes.missing',
  'compare.bridge.yours',
  'compare.bridge.theirs',
  'code.errors.unknownVersion',
  'numbers.stars',
  'group.person',
  'group.full',
  'group.groupSize',
  'group.outOf',
  'group.option',
  'group.onWatchlists',
]);

describe('AC-52 · language', () => {
  it('given the site, when its catalogs are listed, then they are English and Spanish', () => {
    expect(
      readdirSync('src/ui/i18n')
        .filter((f) => /^[a-z]{2}\.ts$/.test(f))
        .sort(),
    ).toEqual(['en.ts', 'es.ts']);
  });

  it('given the two catalogs, when their messages are listed, then each has the same ones, taking the same values', () => {
    expect([...flatten(es).keys()].sort()).toEqual([...flatten(en).keys()].sort());
    expect([...arities(es)].sort()).toEqual([...arities(en)].sort());
  });

  it('given a catalog, when it is read, then no message is empty', () => {
    for (const catalog of [en, es]) {
      for (const [path, text] of flatten(catalog)) expect(text.trim(), path).not.toBe('');
    }
  });

  it('given a catalog, when it names the site, then it is synopsia and never its first name', () => {
    for (const catalog of [en, es]) {
      for (const [path, text] of flatten(catalog)) {
        expect(text.toLowerCase(), path).not.toContain('afinidad');
      }
      expect(catalog.footer.notAffiliated).toContain('synopsia');
    }
    expect(en.compare.pageTitle).toBe('Letterboxd compatibility: compare film taste · synopsia');
    expect(es.compare.pageTitle).toBe('Compatibilidad en Letterboxd: compará gustos · synopsia');
  });

  it('given a count of one, when a message is built, then it says one film and not one films', () => {
    expect(en.group.person(2, 1)).toBe('Person 2: 1 film on their watchlist');
    expect(en.group.person(2, 3)).toBe('Person 2: 3 films on their watchlist');
    expect(en.code.historyContents(1, 1, 1)).toContain('(1 film)');
    expect(en.code.historyContents(1, 1, 1)).toContain('1 rating,');
    expect(es.group.person(2, 1)).toBe('Persona 2: 1 película en su watchlist');
    expect(es.group.person(2, 3)).toBe('Persona 2: 3 películas en su watchlist');
    expect(es.code.historyContents(1, 1, 1)).toContain('(1 película)');
    expect(es.code.historyContents(1, 1, 1)).toContain('1 puntaje,');
  });

  it('given every message that takes a count, when it is one, then none puts it before a plural', () => {
    for (const catalog of [en, es]) {
      for (const [path, text] of saidWith(1, catalog)) {
        expect(text, path).not.toMatch(/\b1 (films|ratings|películas|puntajes|vistas)\b/);
      }
    }
    expect(en.dice.intro(1)).toBe('The only film in your watchlist.');
    expect(es.dice.intro(1)).toBe('La única película de tu watchlist.');
    expect(en.compare.ofRatedByBoth(1)).toBe('Of the only film you both rated');
    expect(es.compare.ofRatedByBoth(1)).toBe('De la única película que puntuaron las dos personas');
    expect(es.compare.yoursReady(1)).toBe('Tu historial ya está: 1 vista.');
  });

  it('given every message that takes a count, when it passes a thousand, then it has the separator of its language', () => {
    for (const [catalog, separated] of [
      [en, '1,234'],
      [es, '1.234'],
    ] as const) {
      const said = saidWith(1234, catalog);
      for (const path of NOT_COUNTS) expect(said.map(([p]) => p)).toContain(path);
      for (const [path, text] of said) {
        if (!NOT_COUNTS.has(path)) expect(text, path).not.toMatch(/\b1234\b/);
      }
      expect(catalog.group.person(2, 1234)).toContain(`${separated} `);
      expect(catalog.similar.intro(1234)).toContain(separated);
      expect(catalog.recognition.summary(1234, 1234)).toContain(separated);
      expect(catalog.numbers.count(1234)).toBe(separated);
    }
    expect(es.numbers.stars(4.5)).toBe('4,5');
    expect(en.numbers.stars(4.5)).toBe('4.5');
  });

  it('given a name that starts with the sound of i, when Spanish joins it to another, then it says "e"', () => {
    for (const name of ['Íñigo', 'Yvonne', 'Isabel', 'Hilda']) {
      expect(es.similar.shared('cast', 'Ana', name)).toBe(`Con Ana e ${name}`);
    }
    for (const name of ['Yolanda', 'Hierro', 'Juan']) {
      expect(es.similar.shared('cast', 'Ana', name)).toBe(`Con Ana y ${name}`);
    }
  });

  it('given the catalogs, when they name rewatches and the site, then neither reads as something else', () => {
    for (const [path, text] of flatten(es)) expect(text, path).not.toMatch(/revisi[oó]n/i);
    for (const [path, text] of flatten(en)) expect(text, path).not.toContain('an synopsia');
    // The history may have come from a username, with no export.
    expect(en.compare.yoursReady(3)).not.toContain('export');
    expect(es.compare.yoursReady(3)).not.toContain('export');
  });

  it('given the Spanish catalog, when it writes a number, then the decimal is a comma and the thousands a dot', () => {
    expect(es.recommendations.predicted(4.2, 3.1, 5)).toContain('4,2★');
    expect(es.similar.ratedBoth(3865)).toContain('3.865');
    expect(es.compare.matches.shareShort(0.004)).toContain('0,4%');
  });

  it('given the Spanish catalog, when it speaks to the person, then it uses vos and not tú', () => {
    for (const [path, text] of flatten(es)) {
      expect(text, path).not.toMatch(/\b(tú|tienes|puedes|quieres|eliges|sube tu|trae tu)\b/i);
    }
  });

  it('given a link to another page of the site, when it is written, then it keeps the language of the page it is on', () => {
    const sources = readdirSync('src', { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.svelte'))
      .map((f) => join('src', f));
    expect(sources.length).toBeGreaterThan(10);
    for (const file of sources) {
      const links = [...readFileSync(file, 'utf8').matchAll(/<a\b[^>]*>/gs)].map((m) => m[0]);
      for (const link of links) {
        // A link written as a path, or with a bare variable, would drop out of Spanish.
        expect(link, file).not.toMatch(/href="\/|\{href\}/);
      }
    }
  });

  it('given an address, when its language is read, then Spanish is the one under /es and English every other', () => {
    expect(localeOf('/')).toBe('en');
    expect(localeOf('/compare')).toBe('en');
    expect(localeOf('/es')).toBe('es');
    expect(localeOf('/es/')).toBe('es');
    expect(localeOf('/es/compare')).toBe('es');
    // A page whose name only starts like the prefix is not Spanish.
    expect(localeOf('/escape')).toBe('en');
  });

  it('given an address, when it is moved to a language, then the page is the same one', () => {
    expect(withoutLocale('/es')).toBe('/');
    expect(withoutLocale('/es/compare')).toBe('/compare');
    expect(withoutLocale('/compare')).toBe('/compare');
    expect(withoutLocale('/escape')).toBe('/escape');
    expect(inLocale('/', 'es')).toBe('/es');
    expect(inLocale('/compare', 'es')).toBe('/es/compare');
    expect(inLocale('/es/compare', 'en')).toBe('/compare');
    expect(inLocale('/es/compare', 'es')).toBe('/es/compare');
    expect(inLocale('/es', 'en')).toBe('/');
    // Two slashes at the start of a link would make the browser read what follows as a host.
    expect(inLocale('/es//elsewhere.example/page', 'en')).toBe('/elsewhere.example/page');
    expect(inLocale('/es///elsewhere.example', 'en')).toBe('/elsewhere.example');
  });

  it('given what a browser says it reads, when the language is chosen, then it is the one it prefers among ours, and English when it names neither', () => {
    expect(preferredLocale('es-AR,es;q=0.9,en;q=0.8')).toBe('es');
    expect(preferredLocale('en-US,en;q=0.9,es;q=0.8')).toBe('en');
    expect(preferredLocale('pt-BR,es;q=0.6,en;q=0.5')).toBe('es');
    expect(preferredLocale('fr-FR,fr;q=0.9')).toBe('en');
    expect(preferredLocale('en;q=0.2, es;q=0.7')).toBe('es');
    expect(preferredLocale('es;q=0, en')).toBe('en');
    expect(preferredLocale('')).toBe('en');
    expect(preferredLocale(null)).toBe('en');
    expect(preferredLocale('*')).toBe('en');
    expect(preferredLocale('es;q=abc,,;;,en')).toBe('en');
  });
});
