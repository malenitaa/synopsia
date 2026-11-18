// Films similar to one a person loves. The order comes from how the people of the reference
// population rate them; the reason why adds what the two films have in common.
import type { CatalogFilm } from './catalog.ts';
import { normalizeTitle } from './film-recognition.ts';
import { type Kind, valuesOf } from './taste-profile.ts';

/** Something two films have in common: a director, a cast member, a genre, a country… */
export interface Shared {
  kind: Kind;
  id: string;
}

export interface SimilarFilm {
  film: CatalogFilm;
  /** How alike people rate the two, from 0 to 1. It only orders the list. */
  similarity: number;
  /** How many people of the reference population rated both. */
  raters: number;
  /** The share of them who liked both, or disliked both. */
  agreed: number;
  shared: Shared[];
}

// The reason is read in this order: who made it first, then what kind of film it is.
const ORDER: readonly Kind[] = ['directors', 'composers', 'cast', 'genres', 'countries', 'decades'];

/** What two films have in common, in the order a person would say it. */
export function sharedAttributes(a: CatalogFilm, b: CatalogFilm): Shared[] {
  return ORDER.flatMap((kind) => {
    const theirs = new Set(valuesOf(b, kind));
    return valuesOf(a, kind)
      .filter((id) => theirs.has(id))
      .map((id) => ({ kind, id }));
  });
}

/**
 * The similar films of `film`, from its row of the similarity table, most similar first. Each
 * entry is `[id, similarity, raters, share that agreed]`; a film the catalog does not have is
 * left out.
 */
export function similarFilms(
  film: CatalogFilm,
  row: readonly (readonly [string, number, number, number])[],
  catalogFilm: (id: string) => CatalogFilm | undefined,
): SimilarFilm[] {
  return [...row]
    .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0))
    .flatMap(([id, similarity, raters, agreed]) => {
      const other = catalogFilm(id);
      return other
        ? [{ film: other, similarity, raters, agreed, shared: sharedAttributes(film, other) }]
        : [];
    });
}

/**
 * Films whose title, or one of their other titles, has the text written, ignoring capitals,
 * accents and punctuation. Titles that start with it come first; then the order of `films`.
 */
export function searchFilms(
  films: readonly CatalogFilm[],
  text: string,
  limit: number,
): CatalogFilm[] {
  const wanted = normalizeTitle(text);
  if (wanted === '') return [];
  const starting: CatalogFilm[] = [];
  const containing: CatalogFilm[] = [];
  for (const film of films) {
    const titles = [film.title, ...film.otherTitles].map(normalizeTitle);
    if (titles.some((t) => t.startsWith(wanted))) starting.push(film);
    else if (titles.some((t) => t.includes(wanted))) containing.push(film);
  }
  return [...starting, ...containing].slice(0, limit);
}
