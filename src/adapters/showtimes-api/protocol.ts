// What travels between the browser and the server for the showtimes. The browser sends
// nothing; the answer is data from outside and is checked field by field.
import { readCatalogFilm } from '#adapters/catalog-api/protocol.ts';
import type { Billboard, FilmOnTheBill, Screening } from '#domain/showtimes.ts';

export const SHOWTIMES_PATH = '/api/showtimes';

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === 'string' && x !== '';

function readScreening(x: unknown): Screening | null {
  if (!isObject(x) || !isText(x.cinema) || !isText(x.day) || !isText(x.time)) return null;
  return { cinema: x.cinema, day: x.day, time: x.time };
}

function readFilm(x: unknown): FilmOnTheBill | null {
  if (!isObject(x) || !isText(x.title) || !Array.isArray(x.screenings)) return null;
  if (x.year !== null && !Number.isInteger(x.year)) return null;
  const catalog = x.catalog === null ? null : readCatalogFilm(x.catalog);
  if (x.catalog !== null && !catalog) return null;
  const screenings = x.screenings.map(readScreening);
  if (screenings.some((s) => s === null)) return null;
  return {
    title: x.title,
    year: x.year as number | null,
    catalog,
    screenings: screenings as Screening[],
  };
}

/** The billboard, or null if the answer is not what it should be. */
export function readShowtimesResponse(body: unknown): Billboard | null {
  if (!isObject(body) || !isText(body.updated) || !Array.isArray(body.films)) return null;
  if (!Array.isArray(body.missing) || !body.missing.every(isText)) return null;
  const films = body.films.map(readFilm);
  if (films.some((f) => f === null)) return null;
  return { updated: body.updated, films: films as FilmOnTheBill[], missing: body.missing };
}
