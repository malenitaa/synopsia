// A screening as a cinema chain lists it, before the films of every chain are put together.
// What a chain answers is data from outside: each value is checked before it is kept.

export interface ChainScreening {
  cinema: string;
  /** The calendar day in Buenos Aires, as YYYY-MM-DD: after midnight it is the next day. */
  day: string;
  /** HH:MM in Buenos Aires. */
  time: string;
  /** The title as the cinema writes it, in Spanish. */
  title: string;
  year: number | null;
  /** The cinema's own page for the film, only if it is on the site of its chain. */
  link: string | null;
}

export const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LONGEST_NAME = 120;
const LONGEST_TITLE = 300;
const YEAR_IN_TITLE = /\s*\((\d{4})\)\s*$/;

export function nameOf(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const t = x.trim();
  return t !== '' && t.length <= LONGEST_NAME ? t : null;
}

/** The link, only if it is https and to one of `hosts`. */
export function linkTo(hosts: readonly string[], x: unknown): string | null {
  if (typeof x !== 'string' || x.length > 500) return null;
  try {
    const { protocol, host } = new URL(x);
    return protocol === 'https:' && hosts.includes(host) ? x : null;
  } catch {
    return null;
  }
}

export const yearOf = (x: unknown): number | null =>
  typeof x === 'string' && /^\d{4}-/.test(x) ? Number(x.slice(0, 4)) : null;

/**
 * The title and year of a film. A reissue carries the year of the film in its title, "DUNA
 * (2021)", and the date it opens again elsewhere: the year in the title is the film's.
 */
export function titleAndYear(
  raw: unknown,
  opened: number | null,
): { title: string; year: number | null } | null {
  if (typeof raw !== 'string' || raw.length > LONGEST_TITLE) return null;
  const inTitle = raw.match(YEAR_IN_TITLE);
  const title = raw.replace(YEAR_IN_TITLE, '').trim();
  if (title === '') return null;
  const year = inTitle ? Number(inTitle[1]) : opened;
  return { title, year: year !== null && year > 1880 && year < 2100 ? year : null };
}

/** The day after a YYYY-MM-DD day. */
export function nextDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}
