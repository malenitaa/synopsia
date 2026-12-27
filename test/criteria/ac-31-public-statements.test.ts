import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';

// A sentence can be cut by the line width of the file, so the breaks are taken out.
const textOf = (file: string) => readFileSync(file, 'utf8').replace(/\s+/g, ' ');

/** Every fixed text of a catalog, with where it is. */
function texts(node: unknown, path = ''): [string, string][] {
  if (typeof node === 'string') return [[path, node]];
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    texts(value, path ? `${path}.${key}` : key),
  );
}

describe('AC-31 · what the public documents say', () => {
  it('given the README and SECURITY.md, when they say what exists, then the showtimes do and a link that shares a result does not', () => {
    const readme = textOf('README.md');
    expect(readme).not.toMatch(/soon, from the Buenos Aires|Showtimes and people .* still to come/);
    expect(readme).not.toContain('The share link');
    expect(textOf('SECURITY.md')).not.toContain('That link carries the result');
  });

  it('given a public Letterboxd profile, when SECURITY.md says what is read from it, then it names the likes too', () => {
    const [, section = ''] = textOf('SECURITY.md').split('## What it reads from Letterboxd');
    expect(section.split(' ## ')[0]).toMatch(/film names, years, star ratings and likes/);
  });

  it('given the texts of the site, when they say what is not sent, then it is the file or the code, and never everything', () => {
    for (const catalog of [en, es]) {
      for (const [path, text] of texts(catalog)) {
        expect(text, path).not.toMatch(
          /nothing (is )?(uploaded|sent)|sin (subir|mandar|enviar) nada|no se (sube|manda|envía) nada|only the person who receives it|solo lo ve quien/i,
        );
      }
    }
  });

  it('given the page that builds a code, when it says who sees it, then it says that opening it looks up its titles', () => {
    expect(en.code.intro).toMatch(/looks up the titles .* in our catalog, never the ratings/);
    expect(es.code.intro).toMatch(/buscan los títulos .* en nuestro catálogo, nunca los puntajes/);
    expect(en.privacy.toServer[0]).toContain('a code you open');
    expect(es.privacy.toServer[0]).toContain('un código que abrís');
  });
});
