// The compatibility of two people: the probability that, for a film both watch, both land on
// the same side of their own mean. It is a Beta distribution, so it has a closed form.

import type { Population } from '#ports/population.ts';
import { betaQuantile } from './beta.ts';
import type { History } from './history.ts';
import { divisiveness } from './population.ts';
import { opinions } from './signals.ts';

/** Weighted films in common on which the two agreed and disagreed. */
export interface Evidence {
  agreements: number;
  disagreements: number;
}

/** Where the compatibility starts before any film in common, and how many films that is worth. */
export interface Prior {
  mean: number;
  strength: number;
}

/** A compatibility is never a bare number: it carries its interval. */
export interface Compatibility {
  readonly estimate: number;
  readonly interval: { readonly low: number; readonly high: number; readonly level: 0.9 };
}

/** How much a film counts when two people are compared, by film key. */
export type FilmWeights = (film: string) => number;

/**
 * The weight of each film from how much it splits people in the population, between 0.5 and
 * 2. `catalogIds` gives the catalog id of each film key. A film that was not recognized, or
 * that the population does not have, counts as a typical one. How many people watched a film
 * plays no part: rarity does not move the compatibility.
 */
export function filmWeights(
  population: Population,
  catalogIds: ReadonlyMap<string, string>,
): FilmWeights {
  return (film) => {
    const id = catalogIds.get(film);
    const inPopulation = id === undefined ? null : population.film(id);
    return inPopulation ? divisiveness(inPopulation.spread, population.typicalSpread) : 1;
  };
}

/**
 * Adds up the films both watched. They agree on a film if both are above their own mean or
 * both below. Each film counts as its weight times how much the two opinions count, and a film
 * that sits exactly on the mean of one of them is no evidence. Without weights, every film
 * counts as a typical one.
 */
export function evidenceFromFilmsInCommon(
  a: History,
  b: History,
  weigh: FilmWeights = () => 1,
): Evidence {
  const ofB = opinions(b);
  const evidence: Evidence = { agreements: 0, disagreements: 0 };
  for (const [film, opinionA] of opinions(a)) {
    const opinionB = ofB.get(film);
    if (!opinionB || opinionA.value === 0 || opinionB.value === 0) continue;
    const counts = opinionA.weight * opinionB.weight * weigh(film);
    if (opinionA.value > 0 === opinionB.value > 0) evidence.agreements += counts;
    else evidence.disagreements += counts;
  }
  return evidence;
}

/** The mean of the prior moved by the evidence, without its interval: for tables, not for people. */
export function compatibilityEstimate(evidence: Evidence, prior: Prior): number {
  const a = prior.strength * prior.mean + evidence.agreements;
  const b = prior.strength * (1 - prior.mean) + evidence.disagreements;
  return a / (a + b);
}

/** The prior moved by the evidence. Less evidence leaves a wider interval. */
export function compatibility(evidence: Evidence, prior: Prior): Compatibility {
  const a = prior.strength * prior.mean + evidence.agreements;
  const b = prior.strength * (1 - prior.mean) + evidence.disagreements;
  return {
    estimate: a / (a + b),
    interval: { low: betaQuantile(a, b, 0.05), high: betaQuantile(a, b, 0.95), level: 0.9 },
  };
}
