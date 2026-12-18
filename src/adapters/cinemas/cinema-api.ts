// Reads the showtimes from cinema-api, our own API of what cinemas publish, instead of reading
// each chain here. It covers more chains, and other cities too: only the cinemas of Buenos Aires
// and around it are kept, the ones this site shows.
import { type Place, ZONES } from '#domain/showtimes.ts';
import type { ChainRead } from './own-file.ts';
import { type ChainScreening, DAY, httpsLink, nameOf, TIME } from './screening.ts';

const PAGE = '500';
// A day is about two pages; a list that goes on much longer is not answering as it should.
const MOST_PAGES = 20;
const LONGEST_TITLE = 300;

type Row = Record<string, unknown>;
const row = (x: unknown) => (x ?? {}) as Row;

/** Every row of a list, page after page; null when a page cannot be read. */
async function everyRow(
  url: string,
  params: Record<string, string>,
  ask: (url: string) => Promise<unknown | null>,
): Promise<Row[] | null> {
  const rows: Row[] = [];
  const query = new URLSearchParams({ ...params, limit: PAGE });
  for (let page = 0; page < MOST_PAGES; page++) {
    const { data, meta } = row(await ask(`${url}?${query}`));
    if (!Array.isArray(data)) return null;
    rows.push(...data.map(row));
    const next = row(meta).next_cursor;
    if (typeof next !== 'string') return rows;
    query.set('cursor', next);
  }
  return null;
}

/** Where a cinema is, as this site names it; null outside Buenos Aires and around it. */
function placeOf(cinema: Row): Place | null {
  const zone = ZONES.find((z) => z === cinema.zone) ?? (cinema.city === 'CABA' ? 'city' : null);
  return zone && { city: 'Buenos Aires', zone };
}

/**
 * The screenings of `days`, by source, and where each cinema is. Null when any part could not be
 * read: the last file published is better than one with days or cinemas silently gone. A source
 * the API itself has no data for is named as missing, with no screenings.
 */
export async function readCinemaApi(
  base: string,
  days: readonly string[],
  ask: (url: string) => Promise<unknown | null>,
): Promise<{ chains: ChainRead[]; places: Record<string, Place>; updated: Date } | null> {
  const api = `${base.replace(/\/+$/, '')}/v1`;
  const { data: sources, meta } = row(await ask(`${api}/sources`));
  if (!Array.isArray(sources)) return null;
  // When the API last read the cinemas, which is what the page says. It has none before its
  // first read, and then there is nothing to publish either.
  const updated = new Date(String(row(meta).updated_at));
  if (Number.isNaN(updated.getTime())) return null;
  const cinemaRows = await everyRow(`${api}/cinemas`, {}, ask);
  if (!cinemaRows) return null;

  const cinemas = new Map<unknown, { name: string; place: Place; website: string | null }>();
  for (const c of cinemaRows) {
    const name = nameOf(c.name);
    const place = placeOf(c);
    if (name && place) cinemas.set(c.id, { name, place, website: httpsLink(c.website) });
  }

  const bySource = new Map<unknown, ChainScreening[]>();
  for (const date of days) {
    const showtimes = await everyRow(`${api}/showtimes`, { date }, ask);
    if (!showtimes) return null;
    for (const s of showtimes) {
      const { id, chain } = row(s.cinema);
      const cinema = cinemas.get(id);
      const movie = row(s.movie);
      if (!cinema || typeof s.starts_at !== 'string' || typeof movie.title !== 'string') continue;
      // The API gives the start in the cinema's own time, with its offset from UTC.
      const [day, time] = [s.starts_at.slice(0, 10), s.starts_at.slice(11, 16)];
      const title = movie.title.trim();
      if (!DAY.test(day) || !TIME.test(time) || !title || title.length > LONGEST_TITLE) continue;
      // An independent cinema has no chain: it is a source of its own, with the same id.
      const source = chain ?? id;
      const screenings = bySource.get(source) ?? [];
      bySource.set(source, screenings);
      screenings.push({
        cinema: cinema.name,
        day,
        time,
        title,
        year: typeof movie.year === 'number' ? movie.year : null,
        // Some chains sell each screening at its own address, which would be wrong for the rest
        // of the screenings of the film there: the cinema's own page goes first.
        link: cinema.website ?? httpsLink(s.ticket_url),
      });
    }
  }

  const chains = sources.map(row).flatMap((s): ChainRead[] => {
    const name = nameOf(s.name);
    if (!name) return [];
    const screenings = s.status === 'no_data' ? null : (bySource.get(s.id) ?? []);
    return [{ name, site: httpsLink(s.website), screenings }];
  });
  // A cinema whose source goes by another id still shows, under its own name.
  const known = new Set(sources.map((s) => row(s).id));
  for (const [id, screenings] of bySource) {
    if (!known.has(id) && screenings[0])
      chains.push({ name: screenings[0].cinema, site: null, screenings });
  }
  const places = Object.fromEntries([...cinemas.values()].map((c) => [c.name, c.place]));
  return { chains, places, updated };
}
