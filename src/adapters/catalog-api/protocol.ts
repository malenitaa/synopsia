// What travels between the browser and the server to look films up in the catalog.
// A request carries titles and years, and the id IMDb gives a film when the export brought
// it, and nothing else: anything extra makes it invalid, so a rating or a username can never
// ride along.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Film } from '#domain/history.ts';

export const CANDIDATES_PATH = '/api/catalog/candidates';
export const MAX_FILMS_PER_REQUEST = 2000;
export const MAX_TITLE = 300;

/**
 * Each catalog film goes once and the lists name it by its id, so asking for the same film many
 * times does not make the answer grow with it.
 */
export interface CandidatesBody {
  films: CatalogFilm[];
  /** The ids of the candidates of each film asked, in the order asked. */
  candidates: string[][];
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const hasOnly = (x: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(x).length === keys.length && keys.every((k) => k in x);
/** The id IMDb gives a title, never the one it gives a person (`ur…`). */
export const isImdbId = (x: unknown): x is string =>
  typeof x === 'string' && /^tt\d{1,12}$/.test(x);
export const isYear = (x: unknown): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 1000 && x <= 9999;
const isStrings = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((s) => typeof s === 'string');

export function readRequest(body: unknown): Film[] | null {
  if (!isObject(body) || !hasOnly(body, ['films'])) return null;
  const { films } = body;
  if (!Array.isArray(films) || films.length > MAX_FILMS_PER_REQUEST) return null;
  const out: Film[] = [];
  for (const film of films) {
    if (!isObject(film)) return null;
    const withId = 'imdbId' in film;
    if (!hasOnly(film, withId ? ['title', 'year', 'imdbId'] : ['title', 'year'])) return null;
    const { title, year, imdbId } = film;
    if (typeof title !== 'string' || title.length > MAX_TITLE) return null;
    if (year !== null && !isYear(year)) return null;
    if (withId && !isImdbId(imdbId)) return null;
    out.push(isImdbId(imdbId) ? { title, year, imdbId } : { title, year });
  }
  return out;
}

/** A catalog film as JSON brought it, or null if any field is not what it should be. */
export function readCatalogFilm(x: unknown): CatalogFilm | null {
  if (!isObject(x)) return null;
  const {
    id,
    title,
    otherTitles,
    year,
    imdbId,
    tmdbId,
    directors,
    cast,
    countries,
    composers,
    genres,
  } = x;
  if (typeof id !== 'string' || typeof title !== 'string') return null;
  if (year !== null && !isYear(year)) return null;
  if (imdbId !== null && typeof imdbId !== 'string') return null;
  if (tmdbId !== null && typeof tmdbId !== 'string') return null;
  if (!isStrings(otherTitles) || !isStrings(directors) || !isStrings(cast)) return null;
  if (!isStrings(countries) || !isStrings(composers) || !isStrings(genres)) return null;
  return {
    id,
    title,
    otherTitles,
    year,
    imdbId,
    tmdbId,
    directors,
    cast,
    countries,
    composers,
    genres,
  };
}

/**
 * The answer has to bring one list per film asked, and every film those lists name, or it is not
 * trusted.
 */
export function readResponse(body: unknown, filmsAsked: number): CatalogFilm[][] | null {
  if (!isObject(body) || !Array.isArray(body.films) || !Array.isArray(body.candidates)) return null;
  if (body.candidates.length !== filmsAsked) return null;
  const byId = new Map<string, CatalogFilm>();
  for (const item of body.films) {
    const film = readCatalogFilm(item);
    if (!film) return null;
    byId.set(film.id, film);
  }
  const out: CatalogFilm[][] = [];
  for (const ids of body.candidates) {
    if (!isStrings(ids)) return null;
    const films: CatalogFilm[] = [];
    for (const id of ids) {
      const film = byId.get(id);
      if (!film) return null;
      films.push(film);
    }
    out.push(films);
  }
  return out;
}
