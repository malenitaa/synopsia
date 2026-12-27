// What the catalog keeps right by hand while Wikidata has it wrong. Each line says why, so it
// can be removed once Wikidata is right again.
import type { CatalogFilm } from '#domain/catalog.ts';

export type Correction = Partial<Pick<CatalogFilm, 'title' | 'otherTitles' | 'year'>>;

/** Films to ask for by id, whatever their class and their number of articles. */
export const ASKED_BY_ID: readonly string[] = [
  // Red Cliff: Part I. "Red Cliff" (Q815606) is now typed as a film series, and this new item,
  // with the same IMDb id, has one article.
  'Q142338202',
  // Team Thor has a score and only 4 articles.
  'Q50649511',
  // The First Temptation of Christ has a score and is now typed as a television special.
  'Q76011036',
];

/** What replaces the answer of Wikidata, by film id. */
export const CORRECTIONS: Readonly<Record<string, Correction>> = {
  // Companion: all its dates say 2013.
  Q125933907: { year: 2025 },
  // Nightmare: its English label and its title were replaced with a long line of spam.
  Q387386: { title: 'Nightmare', otherTitles: ['Horror Game Movie'] },
  // The first part was released, and is listed by Letterboxd, as "Red Cliff".
  Q142338202: {
    title: 'Red Cliff',
    otherTitles: ['Chi Bi', 'Red Cliff Part 1', 'Red Cliff Part I', 'Red Cliff: Part I', '赤壁'],
  },
};

export function withCorrections(
  films: readonly CatalogFilm[],
  corrections: Readonly<Record<string, Correction>>,
): CatalogFilm[] {
  return films.map((film) => ({ ...film, ...corrections[film.id] }));
}
