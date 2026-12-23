// Turns the file Sitedigo publishes into the week's billboard: one entry per film, with its
// screenings, recognized in the catalog by title and year. The file is data from outside: a
// row that does not look like a screening is dropped and the rest kept.

import { placesOf } from '#adapters/cinemas/places.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { type CatalogIndex, candidatesFor } from '#domain/film-recognition.ts';
import type { Billboard, FilmOnTheBill, Screening } from '#domain/showtimes.ts';

/** The billboard covers today and the six days after it. */
export const DAYS = 7;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LONGEST_NAME = 120;
const LONGEST_TITLE = 300;

/** Today in Buenos Aires, as YYYY-MM-DD: a screening after midnight belongs to the new day. */
export function dayInBuenosAires(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function daysAfter(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

const text = (x: unknown, longest: number): string | null => {
  if (typeof x !== 'string') return null;
  const t = x.trim();
  return t.length <= longest ? t : null;
};

interface Row {
  titles: string[];
  spanishTitle: string | null;
  year: number | null;
  screening: Screening;
}

function rowOf(x: unknown): Row | null {
  if (typeof x !== 'object' || x === null) return null;
  const r = x as Record<string, unknown>;
  const cinema = text(r.cine, LONGEST_NAME);
  const day = r.fecha;
  const time = r.hora;
  if (!cinema || typeof day !== 'string' || !DAY.test(day)) return null;
  if (typeof time !== 'string' || !TIME.test(time)) return null;
  // The English title first: the site is in English.
  const titles = [r.title_en, r.original_title, r.title_es].map((t) => text(t, LONGEST_TITLE));
  if (titles.some((t) => t === null)) return null;
  const named = (titles as string[]).filter((t) => t !== '');
  if (named.length === 0) return null;
  const year =
    typeof r.year === 'number' && Number.isInteger(r.year) && r.year > 1880 && r.year < 2100
      ? r.year
      : null;
  const spanishTitle = titles[2] || null;
  return { titles: [...new Set(named)], spanishTitle, year, screening: { cinema, day, time } };
}

/** The one catalog film all the titles of a row point to, if there is exactly one. */
function recognize(index: CatalogIndex | null, titles: string[], year: number | null) {
  if (!index) return null;
  const found = new Map<string, CatalogFilm>();
  for (const title of titles)
    for (const film of candidatesFor(index, { title, year })) found.set(film.id, film);
  return found.size === 1 ? ([...found.values()][0] ?? null) : null;
}

const byWhen = (a: Screening, b: Screening) =>
  a.day.localeCompare(b.day) || a.time.localeCompare(b.time) || a.cinema.localeCompare(b.cinema);

// A title in capitals reads worse than the same title written normally.
const shouting = (title: string) => title === title.toUpperCase();

/**
 * The films on from `today` for `DAYS` days, by title. Null when the file is not the one
 * expected. Without a catalog the films are all there, none recognized.
 */
export function billboardFrom(
  source: unknown,
  index: CatalogIndex | null,
  today: string,
): Billboard | null {
  if (typeof source !== 'object' || source === null) return null;
  const s = source as Record<string, unknown>;
  const updated = text(s.updated, 40);
  if (!updated || !Array.isArray(s.screenings)) return null;

  const last = daysAfter(today, DAYS - 1);
  const films = new Map<string, { row: Row; screenings: Map<string, Screening> }>();
  for (const x of s.screenings) {
    const row = rowOf(x);
    if (!row || row.screening.day < today || row.screening.day > last) continue;
    const key = `${row.titles[0]}|${row.year}`;
    const film = films.get(key) ?? { row, screenings: new Map() };
    films.set(key, film);
    const { cinema, day, time } = row.screening;
    film.screenings.set(`${cinema}|${day}|${time}`, row.screening);
  }

  // The source can name one film in two ways, each with its own screenings: it is on the bill
  // once, with all of them.
  const merged = new Map<string, FilmOnTheBill & { seen: Map<string, Screening> }>();
  for (const [key, { row, screenings }] of films) {
    const title = row.titles[0] as string;
    const catalog = recognize(index, row.titles, row.year);
    const film = merged.get(catalog?.id ?? key);
    if (!film) {
      merged.set(catalog?.id ?? key, {
        title,
        ...(row.spanishTitle && row.spanishTitle !== title
          ? { spanishTitle: row.spanishTitle }
          : {}),
        year: row.year,
        catalog,
        screenings: [],
        seen: screenings,
      });
      continue;
    }
    if (shouting(film.title) && !shouting(title)) film.title = title;
    film.year ??= row.year;
    for (const [when, screening] of screenings) film.seen.set(when, screening);
  }
  const bill: FilmOnTheBill[] = [...merged.values()].map(({ seen, ...film }) => ({
    ...film,
    screenings: [...seen.values()].sort(byWhen),
  }));
  bill.sort(
    (a, b) =>
      a.title.localeCompare(b.title, 'en') ||
      (a.year ?? Number.POSITIVE_INFINITY) - (b.year ?? Number.POSITIVE_INFINITY),
  );

  const sources = typeof s.fuentes === 'object' && s.fuentes !== null ? s.fuentes : {};
  const missing = Object.entries(sources).flatMap(([name, state]) => {
    const down = typeof state === 'object' && state !== null && 'fuente_caida' in state;
    const shown = text(name, LONGEST_NAME);
    return down && shown ? [shown] : [];
  });
  return {
    updated,
    credits: [{ name: 'Sitedigo', url: 'https://sitedigo.com/' }],
    films: bill,
    cinemas: placesOf(new Set(bill.flatMap((f) => f.screenings.map((x) => x.cinema)))),
    missing,
  };
}
