// What the browser and the server pass when reading one page of a Letterboxd profile. The
// answer is data from our own server, but it is still checked field by field before use.
import type { ParsedFilmsPage } from './parse-films.ts';
import { MAX_PAGES, USERNAME } from './read-profile.ts';

// The username goes in the body, not in the address: an address ends up in the host's logs.
export const FILMS_PAGE_PATH = '/api/letterboxd';

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isYearOrNull = (x: unknown): x is number | null =>
  x === null || (typeof x === 'number' && Number.isInteger(x) && x >= 1000 && x <= 9999);
const isRatingOrNull = (x: unknown): x is number | null =>
  x === null || (typeof x === 'number' && x >= 0.5 && x <= 5);

/** One parsed page, or null when the answer is not one. */
export function readPageResponse(body: unknown): ParsedFilmsPage | null {
  if (!isObject(body) || !Array.isArray(body.films)) return null;
  if (typeof body.lastPage !== 'number' || !Number.isInteger(body.lastPage) || body.lastPage < 1) {
    return null;
  }
  const films = [];
  for (const film of body.films) {
    if (!isObject(film) || typeof film.title !== 'string') return null;
    if (!isYearOrNull(film.year) || !isRatingOrNull(film.rating)) return null;
    if (typeof film.liked !== 'boolean') return null;
    films.push({ title: film.title, year: film.year, rating: film.rating, liked: film.liked });
  }
  return { films, lastPage: body.lastPage };
}

/** The username and page asked for, or null when the request is not exactly those two. */
export function readPageRequest(body: unknown): { username: string; page: number } | null {
  if (!isObject(body) || Object.keys(body).length !== 2) return null;
  const { username, page } = body;
  if (typeof username !== 'string' || !USERNAME.test(username)) return null;
  // A page past the cap the reader keeps is not a request of ours.
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1 || page > MAX_PAGES) {
    return null;
  }
  return { username, page };
}
