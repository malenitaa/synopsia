// The compatibility of two people, from their histories and the films of each recognized in
// the catalog. It runs in the browser: the histories never leave it.
import type { Population } from '#ports/population.ts';
import { amongPairs, type PlaceAmongPairs } from './among-pairs.ts';
import type { CatalogFilm } from './catalog.ts';
import {
  type Compatibility,
  compatibility,
  evidenceFromFilmsInCommon,
  filmWeights,
} from './compatibility.ts';
import type { History } from './history.ts';
import { priorFromProfiles } from './profile-agreement.ts';
import { tasteProfile } from './taste-profile.ts';

export interface TasteComparison {
  compatibility: Compatibility;
  /** Where the pair falls among the reference pairs; null without a table of pairs. */
  place: PlaceAmongPairs | null;
}

/**
 * `recognized` gives the catalog film of each film key of each history. `reference` are the
 * catalog films the two taste profiles are compared on. Null when the population has not
 * been fitted: without its settings there is no honest number to give.
 */
export function compareTaste(
  a: History,
  b: History,
  recognized: { a: ReadonlyMap<string, CatalogFilm>; b: ReadonlyMap<string, CatalogFilm> },
  population: Population,
  reference: readonly CatalogFilm[],
): TasteComparison | null {
  const { taste, compatibility: start } = population;
  if (!taste || !start) return null;
  const catalogIds = new Map<string, string>();
  for (const films of [recognized.a, recognized.b]) {
    for (const [key, film] of films) catalogIds.set(key, film.id);
  }
  const evidence = evidenceFromFilmsInCommon(a, b, filmWeights(population, catalogIds));
  const prior = priorFromProfiles(
    tasteProfile(a, recognized.a, population, taste),
    tasteProfile(b, recognized.b, population, taste),
    reference,
    population,
    start,
  );
  const result = compatibility(evidence, prior);
  return { compatibility: result, place: amongPairs(result, population.pairs) };
}
