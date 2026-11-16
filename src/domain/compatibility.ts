// The compatibility of two people: the probability that, for a film both watch, both land on
// the same side of their own mean. It is a Beta distribution, so it has a closed form.
import { betaQuantile } from './beta.ts';
import type { History } from './history.ts';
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

/**
 * Adds up the films both watched. They agree on a film if both are above their own mean or
 * both below. Each film counts as the product of how much the two opinions count, and a film
 * that sits exactly on the mean of one of them is no evidence.
 */
export function evidenceFromFilmsInCommon(a: History, b: History): Evidence {
  const ofB = opinions(b);
  const evidence: Evidence = { agreements: 0, disagreements: 0 };
  for (const [film, opinionA] of opinions(a)) {
    const opinionB = ofB.get(film);
    if (!opinionB || opinionA.value === 0 || opinionB.value === 0) continue;
    const counts = opinionA.weight * opinionB.weight;
    if (opinionA.value > 0 === opinionB.value > 0) evidence.agreements += counts;
    else evidence.disagreements += counts;
  }
  return evidence;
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
