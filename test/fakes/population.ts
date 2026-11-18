import type { Prior } from '#domain/compatibility.ts';
import { filmKey } from '#domain/history.ts';
import type { PopulationFilm } from '#domain/population.ts';
import type { ProfileLine } from '#domain/profile-agreement.ts';
import type { TasteSettings } from '#domain/taste-profile.ts';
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
    taste: null,
    compatibility: null,
    referenceFilms: [],
    pairs: [],
    film: (id) => films[id] ?? null,
  };
}

/** The catalog id of each film of the synthetic histories: the title itself. */
export function catalogIds(titles: readonly string[]): Map<string, string> {
  return new Map(titles.map((title) => [filmKey({ title, year: 2000 }), title]));
}

/**
 * How fast each kind of attribute is believed, and the noise of a rating, as the prototype
 * found them on the small MovieLens dataset. The final values are chosen on MovieLens 32M.
 */
export const PROTOTYPE_TASTE: TasteSettings = {
  strengths: { genres: 2, cast: 2, directors: 5, decades: 10, countries: 10, composers: 50 },
  noise: 0.575,
};

/**
 * How the agreement two taste profiles predict maps to the agreement pairs show. An
 * assumption for tests: the profiles are taken at their word, and two profiles that say
 * nothing land on the base rate. The real line is fitted on MovieLens 32M.
 */
export const TEST_LINE: ProfileLine = { profileMean: 0.5, agreementMean: 0.585, slope: 1 };
