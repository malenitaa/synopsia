// Chooses how fast each kind of attribute is believed, and the noise of a rating, on ratings
// the taste profiles do not see. It runs offline over the reference population, never in the
// app.
import type { Population } from '#ports/population.ts';
import type { CatalogFilm } from './catalog.ts';
import {
  KINDS,
  type Kind,
  type Observation,
  predict,
  profileFrom,
  type TasteSettings,
} from './taste-profile.ts';

/** A rating on the person's own scale. */
export interface HeldOutRating {
  film: CatalogFilm;
  value: number;
}

/**
 * One person of the reference population, with their ratings split: the profile learns from
 * `seen`, the settings are chosen on `validation`, and `test` is only for the final error.
 */
export interface HeldOutPerson {
  seen: Observation[];
  validation: HeldOutRating[];
  test: HeldOutRating[];
}

export interface HeldOutError {
  /** Root mean squared error, in deviations of the person's own scale. */
  rmse: number;
  /** Share of the ratings inside the 90% interval of their prediction. */
  inside: number;
  ratings: number;
}

// The 90% interval of a normal distribution goes this many deviations each side.
const Z90 = 1.6448536269514722;
// Each step tries these multiples of the current strength of one kind.
const STEPS = [0.25, 0.5, 2, 4];
const MAX_ROUNDS = 3;

/** How well the profiles predict one part of the held-out ratings. */
export function heldOutError(
  people: readonly HeldOutPerson[],
  population: Population,
  settings: TasteSettings,
  part: 'validation' | 'test',
): HeldOutError {
  let squares = 0;
  let inside = 0;
  let ratings = 0;
  for (const person of people) {
    if (person[part].length === 0) continue;
    const profile = profileFrom(person.seen, population, settings);
    for (const { film, value } of person[part]) {
      const { estimate, interval } = predict(profile, film, population);
      squares += (value - estimate) ** 2;
      if (value >= interval.low && value <= interval.high) inside += 1;
      ratings += 1;
    }
  }
  return ratings === 0
    ? { rmse: 0, inside: 0, ratings }
    : { rmse: Math.sqrt(squares / ratings), inside: inside / ratings, ratings };
}

/**
 * The noise that makes the spread of the validation ratings match what the profiles expect:
 * each error is divided by the uncertainty of its own prediction before averaging.
 */
export function estimateNoise(
  people: readonly HeldOutPerson[],
  population: Population,
  strengths: Record<Kind, number>,
): number {
  let sum = 0;
  let ratings = 0;
  for (const person of people) {
    if (person.validation.length === 0) continue;
    // With a noise of 1 the variance of a prediction is 1 plus the uncertainty of its effects.
    const profile = profileFrom(person.seen, population, { strengths, noise: 1 });
    for (const { film, value } of person.validation) {
      const { estimate, interval } = predict(profile, film, population);
      const variance = ((interval.high - interval.low) / (2 * Z90)) ** 2;
      sum += (value - estimate) ** 2 / variance;
      ratings += 1;
    }
  }
  return ratings === 0 ? 1 : sum / ratings;
}

/**
 * One kind at a time, tries a stronger and a weaker prior and keeps whichever predicts the
 * validation ratings best, until a full round changes nothing. The noise does not move what
 * a profile predicts, only its interval, so it plays no part here.
 */
export function chooseStrengths(
  people: readonly HeldOutPerson[],
  population: Population,
  start: Record<Kind, number>,
): Record<Kind, number> {
  const errorAt = (strengths: Record<Kind, number>) =>
    heldOutError(people, population, { strengths, noise: 1 }, 'validation').rmse;
  let current = { ...start };
  let best = errorAt(current);
  for (let round = 0; round < MAX_ROUNDS; round++) {
    let changed = false;
    for (const kind of KINDS) {
      for (const step of STEPS) {
        const candidate = { ...current, [kind]: current[kind] * step };
        const error = errorAt(candidate);
        if (error < best) {
          best = error;
          current = candidate;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return current;
}

/**
 * The settings, and what they give on the test ratings, next to two baselines: always the
 * person's own mean, which is zero on their own scale, and how the film does in general.
 */
export function fitTaste(
  people: readonly HeldOutPerson[],
  population: Population,
  start: Record<Kind, number>,
) {
  const strengths = chooseStrengths(people, population, start);
  const settings: TasteSettings = {
    strengths,
    noise: estimateNoise(people, population, strengths),
  };
  let personMean = 0;
  let film = 0;
  let ratings = 0;
  for (const person of people) {
    for (const rating of person.test) {
      personMean += rating.value ** 2;
      film += (rating.value - (population.film(rating.film.id)?.score ?? 0)) ** 2;
      ratings += 1;
    }
  }
  const rmse = (squares: number) => (ratings === 0 ? 0 : Math.sqrt(squares / ratings));
  return {
    settings,
    validation: heldOutError(people, population, settings, 'validation'),
    test: heldOutError(people, population, settings, 'test'),
    baselines: { personMean: rmse(personMean), film: rmse(film) },
  };
}
