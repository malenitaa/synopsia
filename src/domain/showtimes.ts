// The films on in Buenos Aires cinemas this week, with where and when each one is on, and, for
// one person, in the order of how much the model predicts they would like each one.
import type { Population } from '#ports/population.ts';
import type { CatalogFilm } from './catalog.ts';
import type { History } from './history.ts';
import { type Recommendation, recommend } from './recommendations.ts';

export interface Screening {
  cinema: string;
  /** The day in Buenos Aires, as YYYY-MM-DD. */
  day: string;
  /** The time in Buenos Aires, as HH:MM. */
  time: string;
  /** The cinema's own page for the film, when the source gives one. */
  link?: string;
}

export interface FilmOnTheBill {
  /** The title in English when there is one, or else the one the source gives. */
  title: string;
  /** The title the cinemas here show it under, when it is another. */
  spanishTitle?: string;
  year: number | null;
  /** The catalog film it was recognized as; null when the catalog has none, or more than one. */
  catalog: CatalogFilm | null;
  /** In order of day and time. */
  screenings: Screening[];
}

/** Where in Greater Buenos Aires a cinema is: the city itself, or on one side of it. */
export const ZONES = ['city', 'north', 'west', 'south'] as const;
export type Zone = (typeof ZONES)[number];

/** Where a cinema is. What is not known of it shows only when nothing narrower is picked. */
export interface Place {
  city: string;
  zone: Zone | null;
  /** The neighborhood, or the town when it is outside the city itself. */
  area: string | null;
}

/** The city itself, or the towns around it, which are not part of it. */
export type Part = 'city' | 'around';

/** The place a person picks on the page: a city, and maybe a part of it and one of its areas. */
export interface PlacePick {
  city: string;
  part: Part | null;
  area: string | null;
}

export interface Billboard {
  /** When the source last read the cinemas, as it says it. */
  updated: string;
  /** Who gathered the showtimes, to credit with a link. */
  credits: { name: string; url: string }[];
  films: FilmOnTheBill[];
  /** Where each cinema with a screening is. */
  cinemas: Record<string, Place>;
  /** The cinemas the source could not read this time: their films are missing. */
  missing: string[];
}

export type ShowtimesError = { kind: 'showtimes-unavailable' };

export interface OrderedBill {
  /** The films the model can predict, the one the person would like the most first. */
  ranked: { film: FilmOnTheBill; recommendation: Recommendation }[];
  /** The films it cannot: already watched, or not in the catalog. In the order of the bill. */
  rest: FilmOnTheBill[];
}

/**
 * The films on the bill in the order of the recommendations: the same prediction, interval and
 * rule that a film already watched does not come out among them. Null when the population has
 * not been fitted.
 */
export function orderTheBill(
  billboard: Billboard,
  history: History,
  recognized: ReadonlyMap<string, CatalogFilm>,
  population: Population,
): OrderedBill | null {
  const byId = new Map<string, FilmOnTheBill>();
  for (const film of billboard.films)
    if (film.catalog && !byId.has(film.catalog.id)) byId.set(film.catalog.id, film);
  const candidates = [...byId.values()].flatMap((f) => (f.catalog ? [f.catalog] : []));
  const found = recommend(history, recognized, candidates, population, candidates.length);
  if (!found) return null;
  const ranked = found.flatMap((recommendation) => {
    const film = byId.get(recommendation.film.id);
    return film ? [{ film, recommendation }] : [];
  });
  const shown = new Set(ranked.map((r) => r.film));
  return { ranked, rest: billboard.films.filter((f) => !shown.has(f)) };
}

/** The title of a film for someone reading in a language. */
export const titleIn = (film: FilmOnTheBill, language: 'en' | 'es'): string =>
  (language === 'es' ? film.spanishTitle : undefined) ?? film.title;

/** The cities of the cinemas, by name. */
export function citiesOf(cinemas: Readonly<Record<string, Place>>): string[] {
  return [...new Set(Object.values(cinemas).map((p) => p.city))].sort((a, b) =>
    a.localeCompare(b, 'en'),
  );
}

export const partOf = ({ zone }: Place): Part | null =>
  zone === null ? null : zone === 'city' ? 'city' : 'around';

/** The parts of a city that have a cinema, the city itself first, with their areas by name. */
export function areasOf(
  cinemas: Readonly<Record<string, Place>>,
  city: string,
): { part: Part; areas: string[] }[] {
  return (['city', 'around'] as const).flatMap((part) => {
    const places = Object.values(cinemas).filter((p) => p.city === city && partOf(p) === part);
    const areas = new Set(places.flatMap((p) => (p.area === null ? [] : [p.area])));
    return places.length === 0
      ? []
      : [{ part, areas: [...areas].sort((a, b) => a.localeCompare(b, 'es')) }];
  });
}

/**
 * The film with only its screenings in the place picked, or null when none is left. The place
 * only filters: the order of the films stays the one of the taste.
 */
export function filmIn(
  film: FilmOnTheBill,
  cinemas: Readonly<Record<string, Place>>,
  pick: PlacePick,
): FilmOnTheBill | null {
  const screenings = film.screenings.filter((s) => {
    const place = Object.hasOwn(cinemas, s.cinema) ? cinemas[s.cinema] : undefined;
    return (
      place?.city === pick.city &&
      (pick.part === null || partOf(place) === pick.part) &&
      (pick.area === null || place.area === pick.area)
    );
  });
  if (screenings.length === 0) return null;
  return screenings.length === film.screenings.length ? film : { ...film, screenings };
}

/** A day, as YYYY-MM-DD, and a time, as HH:MM, in Buenos Aires: how a screening says its own. */
export interface Clock {
  day: string;
  time: string;
}

/** What the clocks of Buenos Aires say at a moment, wherever the person is. */
export function clockInBuenosAires(now: Date): Clock {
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
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${part.year}-${part.month}-${part.day}`, time: `${part.hour}:${part.minute}` };
}

const toCome = (s: Screening, now: Clock) =>
  s.day > now.day || (s.day === now.day && s.time >= now.time);

/**
 * The film with only the screenings that have not started, of one day if one is picked, or null
 * when none is left. They stay in order, so the first one is the next.
 */
export function filmFrom(
  film: FilmOnTheBill,
  now: Clock,
  day: string | null,
): FilmOnTheBill | null {
  const screenings = film.screenings.filter(
    (s) => toCome(s, now) && (day === null || s.day === day),
  );
  return screenings.length === 0 ? null : { ...film, screenings };
}

/** The days with a screening still to come, in order. */
export function daysOf(films: readonly FilmOnTheBill[], now: Clock): string[] {
  const days = films.flatMap((f) => f.screenings.filter((s) => toCome(s, now)).map((s) => s.day));
  return [...new Set(days)].sort();
}
