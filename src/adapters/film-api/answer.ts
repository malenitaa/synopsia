// The server side of a film card. It is told the id of one film and keeps nothing.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { FilmCard } from './protocol.ts';

export type FilmCardAnswer =
  | { status: 200; body: FilmCard }
  | { status: 400; body: { error: 'invalid-request' } }
  | { status: 404; body: { error: 'unknown-film' } };

export const CATALOG_ID = /^Q\d+$/;

/** A director with no name is left out: an id means nothing to a person. */
export function answerFilmCard(
  id: string,
  catalogFilm: (id: string) => CatalogFilm | undefined,
  label: (id: string) => string | undefined,
  synopsis: string | null,
): FilmCardAnswer {
  if (!CATALOG_ID.test(id)) return { status: 400, body: { error: 'invalid-request' } };
  const film = catalogFilm(id);
  if (!film) return { status: 404, body: { error: 'unknown-film' } };
  const directors = film.directors.flatMap((d) => label(d) ?? []);
  return {
    status: 200,
    body: { id: film.id, title: film.title, year: film.year, directors, synopsis },
  };
}
