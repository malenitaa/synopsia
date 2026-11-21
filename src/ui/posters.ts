// Which films get a poster next to them. Posters are decoration: the film is always named in
// the text beside it, and a film with no poster simply has none.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Band } from '#domain/film-pair.ts';
import type { Film } from '#domain/history.ts';

export type PosterFilm = { id: string; title: string };

/** The first and the last film of a list that have a poster, so a long list is framed by two. */
export function postersAtTheEnds(
  films: readonly Film[],
  catalogOf: (film: Film) => CatalogFilm | undefined,
): PosterFilm[] {
  const withPoster = films.flatMap((film) => {
    const found = catalogOf(film);
    return found?.tmdbId ? [{ id: found.id, title: film.title }] : [];
  });
  const first = withPoster[0];
  const last = withPoster.at(-1);
  if (!first || !last) return [];
  return first.id === last.id ? [first] : [first, last];
}

/** The first films of a ranked list that have a poster: the ones most worth watching. */
export function postersAtTheTop(
  films: readonly Film[],
  catalogOf: (film: Film) => CatalogFilm | undefined,
  count = 2,
): PosterFilm[] {
  const top: PosterFilm[] = [];
  for (const film of films) {
    const found = catalogOf(film);
    if (found?.tmdbId) top.push({ id: found.id, title: film.title });
    if (top.length === count) break;
  }
  return top;
}

/** The catalog film of each film pair, as the catalog that ships with the app names it. */
export const PAIR_FILMS: Record<Band, string> = {
  enemies: 'Q1121597',
  rivals: 'Q190956',
  eitherWay: 'Q471169',
  friends: 'Q171048',
  inseparable: 'Q127367',
};
