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
    // Two films of a history can be the same one in the catalog: its poster goes once.
    if (found?.tmdbId && !top.some((p) => p.id === found.id)) {
      top.push({ id: found.id, title: film.title });
    }
    if (top.length === count) break;
  }
  return top;
}

/** The poster of each film pair, a file of the site: static/pairs/. */
export const pairPoster = (band: Band) => `/pairs/${band}.jpg`;
