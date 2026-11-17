// Where the compatibility of a pair starts before any film in common: the agreement their two
// taste profiles predict on a set of reference films that neither has to have watched.
import type { Population } from '#ports/population.ts';
import type { CatalogFilm } from './catalog.ts';
import type { Prior } from './compatibility.ts';
import { divisiveness } from './population.ts';
import { predict, type TasteProfile } from './taste-profile.ts';

/**
 * The agreement two profiles predict is not yet the agreement pairs show: profiles are
 * uncertain and pull toward the middle. A line fitted on the reference population maps one to
 * the other. `profileMean` and `agreementMean` are the means of both over its pairs.
 */
export interface ProfileLine {
  profileMean: number;
  agreementMean: number;
  slope: number;
}

export interface ProfilePriorSettings {
  line: ProfileLine;
  /** How many films in common the start is worth. */
  strength: number;
}

// The 90% interval of a normal distribution goes this many deviations each side.
const Z90 = 1.6448536269514722;
// Kept away from certainty: the profiles alone never settle a pair.
const LOWEST = 0.05;
const HIGHEST = 0.95;

/**
 * For each reference film, the probability that each person lands above their own mean on
 * it. Two people agree on it if both land above or both below. Films that split people
 * weigh more, as they do with films in common. With no reference films the start is the
 * agreement of the average pair.
 */
export function priorFromProfiles(
  a: TasteProfile,
  b: TasteProfile,
  reference: readonly CatalogFilm[],
  population: Population,
  settings: ProfilePriorSettings,
): Prior {
  const { line, strength } = settings;
  let agreed = 0;
  let total = 0;
  for (const film of reference) {
    const pa = aboveOwnMean(a, film, population);
    const pb = aboveOwnMean(b, film, population);
    const inPopulation = population.film(film.id);
    const weight = inPopulation ? divisiveness(inPopulation.spread, population.typicalSpread) : 1;
    agreed += weight * (pa * pb + (1 - pa) * (1 - pb));
    total += weight;
  }
  if (total === 0) return { mean: line.agreementMean, strength };
  const mean = line.agreementMean + line.slope * (agreed / total - line.profileMean);
  return { mean: Math.min(HIGHEST, Math.max(LOWEST, mean)), strength };
}

function aboveOwnMean(profile: TasteProfile, film: CatalogFilm, population: Population): number {
  const { estimate, interval } = predict(profile, film, population);
  const deviation = (interval.high - interval.low) / (2 * Z90);
  return normalBelow(estimate / deviation);
}

/** The probability that a standard normal is below `x`. */
function normalBelow(x: number): number {
  return 0.5 * (1 + Math.sign(x) * erf(Math.abs(x) / Math.SQRT2));
}

/** The error function for x of 0 or more, to within 1.5e-7 (Abramowitz and Stegun 7.1.26). */
function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return 1 - poly * Math.exp(-x * x);
}
