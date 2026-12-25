// Cinemark Hoyts: the API its own site calls for its cinemas, films and sessions (ADR-0023).
// One request for the cinemas, one for the films and one per cinema of Buenos Aires.
import {
  type ChainScreening,
  DAY,
  httpsLink,
  nameOf,
  TIME,
  titleAndYear,
  yearOf,
} from './screening.ts';

export const CINEMARK_API = 'https://bff.cinemark.com.ar/api/cinema';
/** The API answers for the country in this header. */
export const CINEMARK_HEADERS = { country: 'AR' };
const FILM_PAGE = 'https://www.cinemark.com.ar/pelicula/';

export interface CinemarkTheater {
  id: string;
  name: string;
}

interface CinemarkMovie {
  title: string;
  year: number | null;
  link: string | null;
}

const dataOf = (source: unknown): unknown[] | null => {
  const data = (source as { data?: unknown } | null)?.data;
  return Array.isArray(data) ? data : null;
};

// Rows that came and could not be read, not one of them, mean that the format changed. A list
// that came empty is a cinema with nothing on.
const unlessAllDropped = <T>(rows: unknown[], read: T[]): T[] | null =>
  rows.length > 0 && read.length === 0 ? null : read;

// The API's own names for the city of Buenos Aires and its province; the rest is elsewhere.
const BUENOS_AIRES = new Set(['CABA', 'Buenos Aires']);

export function cinemarkTheaters(source: unknown): CinemarkTheater[] | null {
  const data = dataOf(source);
  if (!data) return null;
  const theaters = data.flatMap((x) => {
    const t = (x ?? {}) as Record<string, unknown>;
    const name = nameOf(t.name);
    const id = typeof t.id === 'number' || typeof t.id === 'string' ? String(t.id) : null;
    if (!name || !id || !/^\d+$/.test(id) || !BUENOS_AIRES.has(String(t.city))) return [];
    return [{ id, name: `Cinemark Hoyts ${name}` }];
  });
  return unlessAllDropped(data, theaters);
}

/** The films on, by their corporate id. */
export function cinemarkMovies(source: unknown): Map<string, CinemarkMovie> | null {
  const data = dataOf(source);
  if (!data) return null;
  const movies = new Map<string, CinemarkMovie>();
  for (const x of data) {
    const m = (x ?? {}) as Record<string, unknown>;
    const film = titleAndYear(m.title, yearOf(m.openingDate));
    if (!film || typeof m.corporateId !== 'string') continue;
    const slug = typeof m.slug === 'string' && /^[a-z0-9-]{1,200}$/.test(m.slug) ? m.slug : null;
    movies.set(m.corporateId, { ...film, link: slug ? httpsLink(FILM_PAGE + slug) : null });
  }
  return movies;
}

/**
 * The sessions of one cinema. Their time is the cinema's wall clock written with a Z, and a
 * session after midnight keeps the calendar day it is on.
 */
export function cinemarkScreenings(
  theater: CinemarkTheater,
  source: unknown,
  movies: ReadonlyMap<string, CinemarkMovie>,
): ChainScreening[] | null {
  const data = dataOf(source);
  if (!data) return null;
  const screenings = data.flatMap((x) => {
    const s = (x ?? {}) as Record<string, unknown>;
    const movie = typeof s.corporateId === 'string' ? movies.get(s.corporateId) : undefined;
    const when = typeof s.sessionDateTime === 'string' ? s.sessionDateTime : '';
    const day = when.slice(0, 10);
    const time = when.slice(11, 16);
    if (!movie || !DAY.test(day) || !TIME.test(time)) return [];
    return [{ cinema: theater.name, day, time, ...movie }];
  });
  return unlessAllDropped(data, screenings);
}
