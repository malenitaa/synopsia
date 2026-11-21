// The taste profile of one person: what they add, on their own scale, for each director, cast
// member, decade, genre, country and composer of the films they watched. It is a Bayesian
// ridge regression: every effect starts at zero and needs evidence to move, and the posterior
// is exact, so each preference and each prediction carries its own uncertainty.
import type { Population } from '#ports/population.ts';
import type { CatalogFilm } from './catalog.ts';
import type { History } from './history.ts';
import { opinions } from './signals.ts';

export const KINDS = ['genres', 'decades', 'countries', 'directors', 'cast', 'composers'] as const;
export type Kind = (typeof KINDS)[number];

export interface TasteSettings {
  /**
   * How much evidence each kind of attribute needs before it is believed: the precision of
   * its prior, relative to the noise. A higher number keeps its effects nearer zero.
   */
  strengths: Record<Kind, number>;
  /** The variance of a rating around what the profile predicts, on the own scale. */
  noise: number;
}

/** A value with its 90% interval. Nothing the profile says comes without one. */
export interface Estimate {
  readonly estimate: number;
  readonly interval: { readonly low: number; readonly high: number; readonly level: 0.9 };
}

/** What the person adds for one attribute, in deviations of their own scale. */
export interface Preference extends Estimate {
  readonly kind: Kind;
  /** A Wikidata id, or the first year of a decade, such as "1990". */
  readonly id: string;
}

export interface TasteProfile {
  readonly kinds: readonly Kind[];
  readonly ids: readonly string[];
  readonly index: ReadonlyMap<string, number>;
  /** Posterior mean of each effect. */
  readonly effects: Float64Array;
  /** Cholesky factor of the posterior precision, row by row, without the noise. */
  readonly factor: Float64Array;
  readonly noise: number;
}

// The 90% interval of a normal distribution goes this many deviations each side.
const Z90 = 1.6448536269514722;
// Past this many attributes the exact solve gets slow on a phone. The ones kept are the ones
// that show up in the most of the person's films.
const MAX_ATTRIBUTES = 600;

const keyOf = (kind: Kind, id: string) => `${kind}:${id}`;

/** The values of one kind of attribute of a film; a decade is the first year of it, such as "1990". */
export function valuesOf(film: CatalogFilm, kind: Kind): readonly string[] {
  if (kind === 'decades')
    return film.year === null ? [] : [String(Math.floor(film.year / 10) * 10)];
  return film[kind];
}

/** The row of a film: each kind of attribute adds the average of its values. */
function rowOf(film: CatalogFilm, index: ReadonlyMap<string, number>) {
  const at: number[] = [];
  const values: number[] = [];
  for (const kind of KINDS) {
    const of = valuesOf(film, kind);
    for (const id of of) {
      const i = index.get(keyOf(kind, id));
      if (i === undefined) continue;
      at.push(i);
      values.push(1 / of.length);
    }
  }
  return { at, values };
}

/** How the film does in general, from the population. Zero when it has no such number. */
function generalScore(film: CatalogFilm, population: Population): number {
  return population.film(film.id)?.score ?? 0;
}

/**
 * Builds the profile from every film the person has an opinion on that is in the catalog.
 * `films` gives the catalog film of each film key. What the person adds is read against how
 * the film does in general, so liking what nearly everyone likes says little about them.
 */
export function tasteProfile(
  history: History,
  films: ReadonlyMap<string, CatalogFilm>,
  population: Population,
  settings: TasteSettings,
): TasteProfile {
  const observed: Observation[] = [];
  for (const [key, opinion] of opinions(history)) {
    const film = films.get(key);
    if (film) observed.push({ film, value: opinion.value, weight: opinion.weight });
  }
  return profileFrom(observed, population, settings);
}

/** An opinion on a catalog film: on the person's own scale, and how much it counts. */
export interface Observation {
  film: CatalogFilm;
  value: number;
  weight: number;
}

/** The profile from opinions already read on the person's own scale. */
export function profileFrom(
  observed: readonly Observation[],
  population: Population,
  settings: TasteSettings,
): TasteProfile {
  const counts = new Map<string, { kind: Kind; id: string; films: number }>();
  for (const { film } of observed) {
    for (const kind of KINDS) {
      for (const id of new Set(valuesOf(film, kind))) {
        const key = keyOf(kind, id);
        const seen = counts.get(key) ?? { kind, id, films: 0 };
        seen.films += 1;
        counts.set(key, seen);
      }
    }
  }
  const kept = [...counts]
    .sort(([a, x], [b, y]) => y.films - x.films || (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, MAX_ATTRIBUTES);
  const index = new Map(kept.map(([key], i) => [key, i]));
  const n = kept.length;

  // The normal equations, each film weighted by how much its opinion counts.
  const precision = new Float64Array(n * n);
  const rhs = new Float64Array(n);
  for (const { film, value, weight } of observed) {
    const { at, values } = rowOf(film, index);
    const residual = value - generalScore(film, population);
    for (let a = 0; a < at.length; a++) {
      const i = at[a] as number;
      const va = values[a] as number;
      rhs[i] = (rhs[i] as number) + weight * va * residual;
      for (let b = 0; b < at.length; b++) {
        const j = at[b] as number;
        precision[i * n + j] =
          (precision[i * n + j] as number) + weight * va * (values[b] as number);
      }
    }
  }
  kept.forEach(([, { kind }], i) => {
    precision[i * n + i] = (precision[i * n + i] as number) + settings.strengths[kind];
  });

  const factor = cholesky(precision, n);
  return {
    kinds: kept.map(([, { kind }]) => kind),
    ids: kept.map(([, { id }]) => id),
    index,
    effects: backward(factor, n, forward(factor, n, rhs)),
    factor,
    noise: settings.noise,
  };
}

/** Every attribute of the profile with what the person adds for it. */
export function preferences(profile: TasteProfile): Preference[] {
  const n = profile.ids.length;
  return profile.ids.map((id, i) => {
    const unit = new Float64Array(n);
    unit[i] = 1;
    const variance = profile.noise * squaredNorm(forward(profile.factor, n, unit));
    return {
      kind: profile.kinds[i] as Kind,
      id,
      ...around(profile.effects[i] as number, variance),
    };
  });
}

/**
 * The estimate of `predict` alone, without its interval. It costs a few sums, where the
 * interval costs a solve over every attribute of the profile: enough to order thousands of
 * films before predicting the few that are shown.
 */
export function expected(profile: TasteProfile, film: CatalogFilm, population: Population): number {
  const { at, values } = rowOf(film, profile.index);
  let estimate = generalScore(film, population);
  at.forEach((i, k) => {
    estimate += (values[k] as number) * (profile.effects[i] as number);
  });
  return estimate;
}

/**
 * How much the person would like a film, on their own scale, with the uncertainty of the
 * effects and the noise of a single rating. A film with nothing the profile knows is predicted
 * as it does in general.
 */
export function predict(
  profile: TasteProfile,
  film: CatalogFilm,
  population: Population,
): Estimate {
  const n = profile.ids.length;
  const { at, values } = rowOf(film, profile.index);
  const row = new Float64Array(n);
  let estimate = generalScore(film, population);
  at.forEach((i, k) => {
    const v = values[k] as number;
    row[i] = (row[i] as number) + v;
    estimate += v * (profile.effects[i] as number);
  });
  const spread = at.length === 0 ? 0 : squaredNorm(forward(profile.factor, n, row));
  return around(estimate, profile.noise * (1 + spread));
}

function around(estimate: number, variance: number): Estimate {
  const half = Z90 * Math.sqrt(variance);
  return { estimate, interval: { low: estimate - half, high: estimate + half, level: 0.9 } };
}

/** Lower triangular L with L·Lᵀ = A, for a symmetric positive definite A of size n. */
function cholesky(a: Float64Array, n: number): Float64Array {
  const l = new Float64Array(a);
  for (let j = 0; j < n; j++) {
    let d = l[j * n + j] as number;
    for (let k = 0; k < j; k++) d -= (l[j * n + k] as number) ** 2;
    d = Math.sqrt(d);
    l[j * n + j] = d;
    for (let i = j + 1; i < n; i++) {
      let s = l[i * n + j] as number;
      for (let k = 0; k < j; k++) s -= (l[i * n + k] as number) * (l[j * n + k] as number);
      l[i * n + j] = s / d;
    }
    // Only the lower triangle is kept, so a row can be read as it is.
    for (let k = j + 1; k < n; k++) l[j * n + k] = 0;
  }
  return l;
}

/** Solves L·y = b. */
function forward(l: Float64Array, n: number, b: Float64Array): Float64Array {
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = b[i] as number;
    for (let k = 0; k < i; k++) s -= (l[i * n + k] as number) * (y[k] as number);
    y[i] = s / (l[i * n + i] as number);
  }
  return y;
}

/** Solves Lᵀ·x = y. */
function backward(l: Float64Array, n: number, y: Float64Array): Float64Array {
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i] as number;
    for (let k = i + 1; k < n; k++) s -= (l[k * n + i] as number) * (x[k] as number);
    x[i] = s / (l[i * n + i] as number);
  }
  return x;
}

function squaredNorm(v: Float64Array): number {
  let s = 0;
  for (const x of v) s += x * x;
  return s;
}
