// What the browser and the server pass when reading one page of a Letterboxd profile. The
// answer is data from our own server, but it is still checked field by field before use.
import type { ParsedFilmsPage } from './parse-films.ts';

export const filmsPagePath = (user: string, page: number) =>
  `/api/letterboxd/${encodeURIComponent(user)}?page=${page}`;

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
    films.push({ title: film.title, year: film.year, rating: film.rating });
  }
  return { films, lastPage: body.lastPage };
}
