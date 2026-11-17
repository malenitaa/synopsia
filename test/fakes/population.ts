import type { Prior } from '#domain/compatibility.ts';
import { filmKey } from '#domain/history.ts';
import type { PopulationFilm } from '#domain/population.ts';
import type { Population } from '#ports/population.ts';

/**
 * The prior the prototype found on the small MovieLens dataset: pairs agree on 58.5% of the
 * films they both watched, and that is worth 32 films of evidence. The final numbers come
 * from the reference population.
 */
export const PROTOTYPE_PRIOR: Prior = { mean: 0.585, strength: 32 };

export const TYPICAL_SPREAD = 0.9;

/** A population held in memory. `films` goes by catalog id. */
export function fakePopulation(films: Record<string, PopulationFilm>): Population {
  return {
    baseAgreement: PROTOTYPE_PRIOR.mean,
    typicalSpread: TYPICAL_SPREAD,
    film: (id) => films[id] ?? null,
  };
}

/** The catalog id of each film of the synthetic histories: the title itself. */
export function catalogIds(titles: readonly string[]): Map<string, string> {
  return new Map(titles.map((title) => [filmKey({ title, year: 2000 }), title]));
}
