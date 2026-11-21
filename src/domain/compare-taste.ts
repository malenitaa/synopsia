// The compatibility of two people, from their histories and the films of each recognized in
// the catalog. It runs in the browser: the histories never leave it.
import type { Population } from '#ports/population.ts';
import { amongPairs, type PlaceAmongPairs } from './among-pairs.ts';
import type { CatalogFilm } from './catalog.ts';
import { favoritesTheOtherHasNotSeen } from './comparison.ts';
import {
  type Compatibility,
  compatibility,
  evidenceFromFilmsInCommon,
  filmWeights,
} from './compatibility.ts';
import { filmKey, type History, type WatchedFilm } from './history.ts';
import { priorFromProfiles } from './profile-agreement.ts';
import { expected, type TasteProfile, tasteProfile } from './taste-profile.ts';

export interface TasteComparison {
  compatibility: Compatibility;
  /** Where the pair falls among the reference pairs; null without a table of pairs. */
  place: PlaceAmongPairs | null;
  /** The favorites of A that B has not seen, first the ones B would most likely enjoy. */
  favoritesOfA: WatchedFilm[];
  /** The same the other way round. */
  favoritesOfB: WatchedFilm[];
}

/**
 * `recognized` gives the catalog film of each film key of each history. `reference` are the
 * catalog films the two taste profiles are compared on, and `favorites` how many favorites
 * of each to give. Null when the population has not been fitted: without its settings there
 * is no honest number to give.
 */
export function compareTaste(
  a: History,
  b: History,
  recognized: { a: ReadonlyMap<string, CatalogFilm>; b: ReadonlyMap<string, CatalogFilm> },
  population: Population,
  reference: readonly CatalogFilm[],
  favorites: number,
): TasteComparison | null {
  const { taste, compatibility: start } = population;
  if (!taste || !start) return null;
  const catalogIds = new Map<string, string>();
  for (const films of [recognized.a, recognized.b]) {
    for (const [key, film] of films) catalogIds.set(key, film.id);
  }
  const evidence = evidenceFromFilmsInCommon(a, b, filmWeights(population, catalogIds));
  const profileA = tasteProfile(a, recognized.a, population, taste);
  const profileB = tasteProfile(b, recognized.b, population, taste);
  const prior = priorFromProfiles(profileA, profileB, reference, population, start);
  const result = compatibility(evidence, prior);
  // The estimate alone is enough to order the favorites: no interval is shown for them.
  const wouldLike =
    (profile: TasteProfile, films: ReadonlyMap<string, CatalogFilm>) => (w: WatchedFilm) => {
      const film = films.get(filmKey(w));
      return film ? expected(profile, film, population) : null;
    };
  return {
    compatibility: result,
    place: amongPairs(result, population.pairs),
    favoritesOfA: favoritesTheOtherHasNotSeen(a, b, favorites, wouldLike(profileB, recognized.a)),
    favoritesOfB: favoritesTheOtherHasNotSeen(b, a, favorites, wouldLike(profileA, recognized.b)),
  };
}
