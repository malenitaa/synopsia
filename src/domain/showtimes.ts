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
  /** The title the source gives. */
  title: string;
  year: number | null;
  /** The catalog film it was recognized as; null when the catalog has none, or more than one. */
  catalog: CatalogFilm | null;
  /** In order of day and time. */
  screenings: Screening[];
}

export interface Billboard {
  /** When the source last read the cinemas, as it says it. */
  updated: string;
  /** Who gathered the showtimes, to credit with a link. */
  credits: { name: string; url: string }[];
  films: FilmOnTheBill[];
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
