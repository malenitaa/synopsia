// Films a person has not watched, ordered by how much their taste profile predicts they would
// like them. It runs in the browser, over a set of candidate films it is given.
import type { Population } from '#ports/population.ts';
import type { CatalogFilm } from './catalog.ts';
import { normalizeTitle } from './film-recognition.ts';
import { filmKey, type History } from './history.ts';
import { fromOwnScale } from './own-scale.ts';
import { type Estimate, expected, predict, tasteProfile } from './taste-profile.ts';

export interface Recommendation {
  film: CatalogFilm;
  /** On the person's own scale, with its 90% interval. */
  prediction: Estimate;
  /** The same in the stars of their export; null when they rated nothing to read it against. */
  stars: Estimate | null;
}

/**
 * The `count` candidates the person is predicted to like the most. A film they watched never
 * comes out: not when it was recognized in the catalog, and not when a candidate has the
 * title of a film they watched and a year at most one off, since sources disagree on years.
 * Null when the population has not been fitted.
 */
export function recommend(
  history: History,
  recognized: ReadonlyMap<string, CatalogFilm>,
  candidates: readonly CatalogFilm[],
  population: Population,
  count: number,
): Recommendation[] | null {
  const { taste } = population;
  if (!taste) return null;
  const watchedIds = new Set<string>();
  const watchedTitles = new Set<string>();
  for (const film of history.watched) {
    const found = recognized.get(filmKey(film));
    if (found) watchedIds.add(found.id);
    const title = normalizeTitle(film.title);
    if (film.year === null) watchedTitles.add(title);
    else
      for (const year of [film.year - 1, film.year, film.year + 1])
        watchedTitles.add(`${title}|${year}`);
  }
  const watched = (film: CatalogFilm) =>
    watchedIds.has(film.id) ||
    [film.title, ...film.otherTitles].some((t) => {
      const title = normalizeTitle(t);
      return (
        watchedTitles.has(title) ||
        (film.year !== null && watchedTitles.has(`${title}|${film.year}`))
      );
    });

  const profile = tasteProfile(history, recognized, population, taste);
  const toStars = fromOwnScale(history);
  return (
    candidates
      .filter((film) => !watched(film))
      .map((film) => ({ film, estimate: expected(profile, film, population) }))
      .sort(
        (a, b) =>
          b.estimate - a.estimate || (a.film.id < b.film.id ? -1 : a.film.id > b.film.id ? 1 : 0),
      )
      .slice(0, count)
      // The interval is worked out only for the films that are shown.
      .map(({ film }) => ({ film, prediction: predict(profile, film, population) }))
      .map(({ film, prediction }) => ({
        film,
        prediction,
        stars: toStars && {
          estimate: toStars(prediction.estimate),
          interval: {
            low: toStars(prediction.interval.low),
            high: toStars(prediction.interval.high),
            level: 0.9,
          },
        },
      }))
  );
}
