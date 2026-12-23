// What travels between the browser and the server for the showtimes. The browser sends
// nothing; the answer is data from outside and is checked field by field.
import { readCatalogFilm } from '#adapters/catalog-api/protocol.ts';
import {
  type Billboard,
  type FilmOnTheBill,
  type Place,
  type Screening,
  ZONES,
} from '#domain/showtimes.ts';

export const SHOWTIMES_PATH = '/api/showtimes';

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === 'string' && x !== '';
// A link is rendered as an address on the page: only https ones are kept.
const isHttps = (x: unknown): x is string => {
  try {
    return typeof x === 'string' && new URL(x).protocol === 'https:';
  } catch {
    return false;
  }
};

function readScreening(x: unknown): Screening | null {
  if (!isObject(x) || !isText(x.cinema) || !isText(x.day) || !isText(x.time)) return null;
  const screening: Screening = { cinema: x.cinema, day: x.day, time: x.time };
  if (x.link !== undefined) {
    if (!isHttps(x.link)) return null;
    screening.link = x.link;
  }
  return screening;
}

function readFilm(x: unknown): FilmOnTheBill | null {
  if (!isObject(x) || !isText(x.title) || !Array.isArray(x.screenings)) return null;
  if (x.spanishTitle !== undefined && !isText(x.spanishTitle)) return null;
  if (x.year !== null && !Number.isInteger(x.year)) return null;
  const catalog = x.catalog === null ? null : readCatalogFilm(x.catalog);
  if (x.catalog !== null && !catalog) return null;
  const screenings = x.screenings.map(readScreening);
  if (screenings.some((s) => s === null)) return null;
  return {
    title: x.title,
    ...(x.spanishTitle === undefined ? {} : { spanishTitle: x.spanishTitle }),
    year: x.year as number | null,
    catalog,
    screenings: screenings as Screening[],
  };
}

/** The billboard, or null if the answer is not what it should be. */
export function readShowtimesResponse(body: unknown): Billboard | null {
  if (!isObject(body) || !isText(body.updated) || !Array.isArray(body.films)) return null;
  if (!Array.isArray(body.missing) || !body.missing.every(isText)) return null;
  if (!Array.isArray(body.credits)) return null;
  const credits = body.credits.map((c) =>
    isObject(c) && isText(c.name) && isHttps(c.url) ? { name: c.name, url: c.url } : null,
  );
  if (credits.some((c) => c === null)) return null;
  const films = body.films.map(readFilm);
  if (films.some((f) => f === null)) return null;
  if (!isObject(body.cinemas)) return null;
  // Defined as own keys, so a cinema named "__proto__" stays a cinema.
  const places: [string, Place][] = [];
  for (const [name, place] of Object.entries(body.cinemas)) {
    if (!isObject(place) || !isText(place.city)) return null;
    const zone = place.zone === null ? null : ZONES.find((z) => z === place.zone);
    if (zone === undefined) return null;
    if (place.area !== null && !isText(place.area)) return null;
    places.push([name, { city: place.city, zone, area: place.area }]);
  }
  const cinemas: Record<string, Place> = Object.fromEntries(places);
  return {
    cinemas,
    updated: body.updated,
    credits: credits as Billboard['credits'],
    films: films as FilmOnTheBill[],
    missing: body.missing,
  };
}
