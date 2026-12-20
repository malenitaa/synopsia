// Our own showtimes file (ADR-0023). The scheduled job puts the screenings of every chain it
// read into one file, with each film recognized once; the server reads that file back into the
// week's billboard. The file is checked again when it is read, as anything fetched is.
import { DAYS, daysAfter } from '#adapters/sitedigo/billboard.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import {
  buildIndex,
  type CatalogIndex,
  candidatesFor,
  normalizeTitle,
} from '#domain/film-recognition.ts';
import {
  type Billboard,
  type FilmOnTheBill,
  type Place,
  type Screening,
  ZONES,
} from '#domain/showtimes.ts';
import { placesOf } from './places.ts';
import { type ChainScreening, DAY, httpsLink, nameOf, TIME } from './screening.ts';

export const OWN_FORMAT = 'synopsia-showtimes/1';
/** Where the scheduled workflow publishes the file: an asset of a release kept for it. */
export const OWN_SHOWTIMES_URL =
  'https://github.com/malenitaa/synopsia/releases/download/showtimes/showtimes.json';

/** The home page each chain is credited with. */
const SITES: Record<string, string> = {
  Atlas: 'https://www.atlascines.com/',
  'Cinemark Hoyts': 'https://www.cinemark.com.ar/',
};

interface OwnScreening {
  cinema: string;
  day: string;
  time: string;
  link: string | null;
}

interface OwnFilm {
  title: string;
  year: number | null;
  /** The catalog id it was recognized as. */
  catalog: string | null;
  screenings: OwnScreening[];
}

export interface OwnFile {
  format: typeof OWN_FORMAT;
  updated: string;
  credits: { name: string; url: string }[];
  /** The chains this run could not read. */
  missing: string[];
  /** Where each cinema with a screening is. */
  cinemas: Record<string, Place>;
  films: OwnFilm[];
}

export interface ChainRead {
  name: string;
  /** Its home page, to credit it, when it is not one of `SITES`. */
  site?: string | null;
  /** Null when the chain could not be read. */
  screenings: ChainScreening[] | null;
}

const byWhen = (a: OwnScreening | Screening, b: OwnScreening | Screening) =>
  a.day.localeCompare(b.day) || a.time.localeCompare(b.time) || a.cinema.localeCompare(b.cinema);

// A title in capitals reads worse than the same title written normally by another chain.
const shouting = (title: string) => title === title.toUpperCase();

/**
 * Puts the chains together. A film is recognized by its title in the catalog first, and only
 * when that fails asked to `findTmdb`, which gives a TMDB id the catalog may know. A film with
 * no year is looked up as one of the year it is on: what cinemas show is mostly new, and a bare
 * title is many films. `places` says where the cinemas are when the source knows it.
 */
export async function ownFileFrom(
  chains: readonly ChainRead[],
  catalog: readonly CatalogFilm[],
  findTmdb: (title: string, year: number | null) => Promise<string | null>,
  now: Date,
  places: Readonly<Record<string, Place>> = {},
): Promise<OwnFile> {
  const index = buildIndex(catalog);
  const byTmdb = new Map(catalog.flatMap((f) => (f.tmdbId ? [[f.tmdbId, f.id] as const] : [])));
  const recognized = new Map<string, string | null>();
  async function recognize(title: string, year: number | null): Promise<string | null> {
    const key = `${normalizeTitle(title)}|${year}`;
    if (!recognized.has(key)) {
      const found = candidatesFor(index, { title, year });
      const id =
        found.length === 1
          ? (found[0]?.id ?? null)
          : (byTmdb.get((await findTmdb(title, year)) ?? '') ?? null);
      recognized.set(key, id);
    }
    return recognized.get(key) ?? null;
  }

  const films = new Map<string, OwnFilm & { seen: Set<string> }>();
  for (const chain of chains) {
    for (const s of chain.screenings ?? []) {
      const catalogId = await recognize(s.title, s.year ?? Number(s.day.slice(0, 4)));
      const key = catalogId ?? `${normalizeTitle(s.title)}|${s.year}`;
      let film = films.get(key);
      if (!film) {
        film = {
          title: s.title,
          year: s.year,
          catalog: catalogId,
          screenings: [],
          seen: new Set(),
        };
        films.set(key, film);
      } else if (shouting(film.title) && !shouting(s.title)) film.title = s.title;
      const when = `${s.cinema}|${s.day}|${s.time}`;
      if (film.seen.has(when)) continue;
      film.seen.add(when);
      film.screenings.push({ cinema: s.cinema, day: s.day, time: s.time, link: s.link });
    }
  }

  const read = chains.filter((c) => c.screenings !== null);
  const cinemas = new Set(read.flatMap((c) => (c.screenings ?? []).map((s) => s.cinema)));
  return {
    format: OWN_FORMAT,
    updated: now.toISOString(),
    credits: read.flatMap((c) => {
      const url = c.site ?? SITES[c.name];
      return url ? [{ name: c.name, url }] : [];
    }),
    missing: chains.filter((c) => c.screenings === null).map((c) => c.name),
    cinemas: Object.fromEntries(
      Object.entries(placesOf(cinemas)).map(([cinema, known]) => [
        cinema,
        (Object.hasOwn(places, cinema) && places[cinema]) || known,
      ]),
    ),
    films: [...films.values()]
      .map(({ seen: _, ...film }) => ({ ...film, screenings: film.screenings.sort(byWhen) }))
      .sort((a, b) => a.title.localeCompare(b.title, 'es')),
  };
}

const LONGEST_TITLE = 300;

/**
 * The job writes when it ran in UTC; the page shows it as Buenos Aires time, YYYY-MM-DDTHH:MM,
 * the way Sitedigo writes its own. Anything else is passed on as it is.
 */
function inBuenosAires(updated: string): string {
  const at = new Date(updated);
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(updated) || Number.isNaN(at.getTime())) return updated;
  const part = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}`;
}

function placeIn(x: unknown): Place | null {
  const { city, zone } = (x ?? {}) as Record<string, unknown>;
  const name = nameOf(city);
  if (!name) return null;
  if (zone === null) return { city: name, zone: null };
  const known = ZONES.find((z) => z === zone);
  return known ? { city: name, zone: known } : null;
}

/** The billboard from `today` for `DAYS` days; null when the source is not our file. */
export function ownBillboardFrom(
  source: unknown,
  index: CatalogIndex | null,
  today: string,
): Billboard | null {
  const s = (source ?? {}) as Record<string, unknown>;
  if (s.format !== OWN_FORMAT || typeof s.updated !== 'string' || s.updated.length > 40)
    return null;
  if (!Array.isArray(s.films)) return null;
  const last = daysAfter(today, DAYS - 1);

  const films: FilmOnTheBill[] = [];
  for (const x of s.films) {
    const f = (x ?? {}) as Record<string, unknown>;
    if (typeof f.title !== 'string' || f.title.trim() === '' || f.title.length > LONGEST_TITLE)
      continue;
    if (!Array.isArray(f.screenings)) continue;
    const screenings: Screening[] = f.screenings.flatMap((y) => {
      const r = (y ?? {}) as Record<string, unknown>;
      const cinema = nameOf(r.cinema);
      const { day, time } = r;
      if (!cinema || typeof day !== 'string' || !DAY.test(day) || day < today || day > last)
        return [];
      if (typeof time !== 'string' || !TIME.test(time)) return [];
      const link = httpsLink(r.link);
      return [link ? { cinema, day, time, link } : { cinema, day, time }];
    });
    if (screenings.length === 0) continue;
    const catalog = (typeof f.catalog === 'string' && index?.byId.get(f.catalog)) || null;
    const year =
      typeof f.year === 'number' && Number.isInteger(f.year) && f.year > 1880 && f.year < 2100
        ? f.year
        : null;
    const shownAs = f.title.trim();
    films.push({
      title: catalog ? catalog.title : shownAs,
      ...(catalog && catalog.title !== shownAs ? { spanishTitle: shownAs } : {}),
      year: catalog ? catalog.year : year,
      catalog,
      screenings: screenings.sort(byWhen),
    });
  }
  films.sort(
    (a, b) =>
      a.title.localeCompare(b.title, 'en') ||
      (a.year ?? Number.POSITIVE_INFINITY) - (b.year ?? Number.POSITIVE_INFINITY),
  );

  const credits = (Array.isArray(s.credits) ? s.credits : []).flatMap((c) => {
    const { name, url } = (c ?? {}) as Record<string, unknown>;
    const shown = nameOf(name);
    const link = httpsLink(url);
    return shown && link ? [{ name: shown, url: link }] : [];
  });
  const missing = (Array.isArray(s.missing) ? s.missing : []).flatMap((m) => {
    const shown = nameOf(m);
    return shown ? [shown] : [];
  });
  // Each cinema shown carries its place: the one the file gives, or else the one known here.
  const given = (s.cinemas ?? {}) as Record<string, unknown>;
  const shown = new Set(films.flatMap((f) => f.screenings.map((x) => x.cinema)));
  const known = placesOf(shown);
  const cinemas: Record<string, Place> = Object.fromEntries(
    [...shown].map((cinema) => [
      cinema,
      placeIn(Object.hasOwn(given, cinema) ? given[cinema] : null) ?? (known[cinema] as Place),
    ]),
  );
  return { updated: inBuenosAires(s.updated), credits, missing, cinemas, films };
}
