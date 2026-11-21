// Builds the reference population from MovieLens ratings. Only aggregates leave this file: no
// person id, and no film with so few ratings that one of them could be read back.

import { pairsTable } from '#domain/among-pairs.ts';
import { compatibilityEstimate, type Evidence, type Prior } from '#domain/compatibility.ts';
import type { fitCompatibility } from '#domain/fit-compatibility.ts';
import type { fitTaste } from '#domain/fit-taste.ts';
import { ownScale } from '#domain/own-scale.ts';
import {
  divisiveness,
  type FilmRatings,
  filmInPopulation,
  typicalSpread,
} from '#domain/population.ts';
import type { ProfilePriorSettings } from '#domain/profile-agreement.ts';
import type { TasteSettings } from '#domain/taste-profile.ts';
import type { Population } from '#ports/population.ts';
import type { Random } from '#ports/random.ts';

export const SOURCE = 'MovieLens 32M';
export const CITATION =
  'F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context. ACM Transactions on Interactive Intelligent Systems (TiiS) 5, 4: 19:1–19:19. https://doi.org/10.1145/2827872';

/** One rating of a person. `film` is the catalog id, or null for a film the catalog lacks. */
export interface PersonRating {
  film: string | null;
  rating: number;
}

export interface Options {
  /** How many ratings the starting point of a film is worth. */
  shrinkage: number;
  /** Films with fewer ratings are left out. */
  minRatings: number;
  /** How many people are kept to measure how often pairs agree. */
  sample: number;
  /** A pair counts toward the base rate from this many films in common. */
  minInCommon: number;
  /**
   * The share of people whose ratings are partly held out to fit the taste profile. 30% of
   * their ratings never reach the film scores, so the profiles are judged on ratings nothing
   * in the population has seen.
   */
  heldOutShare: number;
  /** How many of the most rated films the taste profiles of a pair are compared on. */
  referenceFilms: number;
  /** How many of the most rated films recommendations are chosen from. */
  popularFilms: number;
}

export const DEFAULTS: Options = {
  shrinkage: 5,
  minRatings: 20,
  sample: 2000,
  minInCommon: 25,
  heldOutShare: 0.005,
  referenceFilms: 300,
  popularFilms: 10_000,
};

/**
 * How the model did on the held-out ratings and pairs. It is written next to the population
 * file so the acceptance criteria can be checked where the dataset was built. It does not ship.
 */
export interface ValidationReport {
  ratings: Omit<ReturnType<typeof fitTaste>, 'settings'>;
  pairs: ReturnType<typeof fitCompatibility>['evaluation'];
}

/** A held-out person, by catalog id, with each rating on their own scale. */
export interface HeldOutRatings {
  seen: { film: string; value: number }[];
  validation: { film: string; value: number }[];
  test: { film: string; value: number }[];
}

/** The file that ships. Each film is `[score, spread]`, by catalog id. */
export interface ReferencePopulation {
  source: string;
  citation: string;
  summary: {
    people: number;
    ratings: number;
    matchedRatings: number;
    films: number;
    shrinkage: number;
    minRatings: number;
    typicalSpread: number;
    baseAgreement: number;
    pairs: number;
    minInCommon: number;
    heldOutPeople: number;
    heldOutRatings: number;
  };
  films: Record<string, [score: number, spread: number]>;
  /** The most rated films, by catalog id, most rated first. */
  reference: string[];
  /** More of the most rated films, the same way: the ones recommendations come from. */
  popular?: string[];
  /** The compatibility at each percentile of the sampled pairs, once the prior is fitted. */
  pairs?: number[];
  /** Fitted on the held-out ratings after the rest is built. */
  taste?: TasteSettings;
  compatibility?: ProfilePriorSettings;
}

const round = (value: number, decimals: number) => {
  const unit = 10 ** decimals;
  return Math.round(value * unit) / unit;
};

/**
 * Takes the ratings of one person at a time and never their id. `random` picks the people
 * kept for the base rate, so the same ratings and the same seed give the same file.
 */
export function populationBuilder(random: Random, options: Options = DEFAULTS) {
  const films = new Map<string, FilmRatings>();
  const sampled: Map<string, number>[] = [];
  const heldOut: HeldOutRatings[] = [];
  // Weighted films in common of each sampled pair, kept to build the table of pairs once the
  // prior is known.
  let evidenceOfPairs: Evidence[] = [];
  let heldOutRatings = 0;
  let people = 0;
  let ratings = 0;
  let matchedRatings = 0;

  function addPerson(ofPerson: readonly PersonRating[]): void {
    const held = random.next() < options.heldOutShare;
    // Seen, validation or test: 70%, 10% and 20% of the ratings of a held-out person.
    const parts = ofPerson.map(() => {
      if (!held) return 0;
      const draw = random.next();
      return draw < 0.7 ? 0 : draw < 0.8 ? 1 : 2;
    });
    // Their scale comes from everything they rated, also films the catalog lacks, except
    // what is kept for the test.
    const own = ownScale(ofPerson.flatMap((r, i) => (parts[i] === 2 ? [] : [r.rating])));
    const onOwnScale = new Map<string, number>();
    const split: HeldOutRatings = { seen: [], validation: [], test: [] };
    let tellsApart = false;
    ofPerson.forEach(({ film, rating }, i) => {
      const value = own(rating);
      if (value !== 0) tellsApart = true;
      if (film === null) return;
      onOwnScale.set(film, value);
      const part = parts[i] === 0 ? split.seen : parts[i] === 1 ? split.validation : split.test;
      part.push({ film, value });
    });
    if (!tellsApart) return;

    // Only the seen ratings reach the film scores.
    for (const { film, value } of split.seen) {
      const sums = films.get(film) ?? { count: 0, sum: 0, sumOfSquares: 0 };
      sums.count += 1;
      sums.sum += value;
      sums.sumOfSquares += value ** 2;
      films.set(film, sums);
    }
    if (held) {
      heldOut.push(split);
      heldOutRatings += split.validation.length + split.test.length;
    }
    ratings += ofPerson.length;
    matchedRatings += split.seen.length;

    // Reservoir sampling: every person ends up kept with the same probability.
    if (sampled.length < options.sample) sampled.push(onOwnScale);
    else {
      const slot = Math.floor(random.next() * (people + 1));
      if (slot < options.sample) sampled[slot] = onOwnScale;
    }
    people += 1;
  }

  function build(): ReferencePopulation {
    const kept = [...films].filter(([, sums]) => sums.count >= options.minRatings);
    const typical = typicalSpread(
      kept.map(([, sums]) => sums),
      options.shrinkage,
    );
    const spreads = new Map<string, number>();
    const out: ReferencePopulation['films'] = {};
    // Sorted by id, so the file does not depend on the order people came in.
    for (const [id, sums] of kept.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
      const film = filmInPopulation(sums, options.shrinkage, typical);
      spreads.set(id, film.spread);
      out[id] = [round(film.score, 4), round(film.spread, 4)];
    }

    const mostRated = [...kept]
      .sort(([a, x], [b, y]) => y.count - x.count || (a < b ? -1 : a > b ? 1 : 0))
      .map(([id]) => id);
    const { agreed, total, pairs, evidence } = agreementOfPairs(sampled, spreads, typical, options);
    evidenceOfPairs = evidence;
    if (pairs === 0) {
      throw new Error(`no pair of people has ${options.minInCommon} films in common`);
    }
    return {
      source: SOURCE,
      citation: CITATION,
      summary: {
        people,
        ratings,
        matchedRatings,
        films: kept.length,
        shrinkage: options.shrinkage,
        minRatings: options.minRatings,
        typicalSpread: round(typical, 6),
        baseAgreement: round(agreed / total, 6),
        pairs,
        minInCommon: options.minInCommon,
        heldOutPeople: heldOut.length,
        heldOutRatings,
      },
      films: out,
      reference: mostRated.slice(0, options.referenceFilms),
      popular: mostRated.slice(0, options.popularFilms),
    };
  }

  /** The table of pairs for a prior. Call it after `build`. */
  function tableOfPairs(prior: Prior): number[] {
    return pairsTable(evidenceOfPairs.map((e) => compatibilityEstimate(e, prior))).map((v) =>
      round(v, 4),
    );
  }

  return {
    addPerson,
    build,
    heldOut: (): readonly HeldOutRatings[] => heldOut,
    tableOfPairs,
  };
}

/**
 * Over every pair of the sampled people with enough films in common: the films on which both
 * are on the same side of their own mean, and all of them, each weighted by how much it splits
 * people. A film left out of the file counts as a typical one.
 */
function agreementOfPairs(
  sampled: readonly Map<string, number>[],
  spreads: ReadonlyMap<string, number>,
  typical: number,
  options: Options,
) {
  let agreed = 0;
  let total = 0;
  let pairs = 0;
  const evidence: Evidence[] = [];
  for (let i = 0; i < sampled.length; i++) {
    for (let j = i + 1; j < sampled.length; j++) {
      const [few, many] = order(
        sampled[i] as Map<string, number>,
        sampled[j] as Map<string, number>,
      );
      let inCommon = 0;
      let agreedHere = 0;
      let totalHere = 0;
      for (const [film, one] of few) {
        const other = many.get(film);
        if (other === undefined) continue;
        inCommon += 1;
        // A film on the mean of one of them is no evidence either way.
        if (one === 0 || other === 0) continue;
        const spread = spreads.get(film);
        const weight = spread === undefined ? 1 : divisiveness(spread, typical);
        totalHere += weight;
        if (one > 0 === other > 0) agreedHere += weight;
      }
      if (inCommon < options.minInCommon || totalHere === 0) continue;
      agreed += agreedHere;
      total += totalHere;
      pairs += 1;
      evidence.push({ agreements: agreedHere, disagreements: totalHere - agreedHere });
    }
  }
  return { agreed, total, pairs, evidence };
}

function order<T extends { size: number }>(a: T, b: T): [T, T] {
  return a.size <= b.size ? [a, b] : [b, a];
}

/** The built file as the domain asks for it. */
export function asPopulation(reference: ReferencePopulation): Population {
  return {
    baseAgreement: reference.summary.baseAgreement,
    typicalSpread: reference.summary.typicalSpread,
    taste: reference.taste ?? null,
    compatibility: reference.compatibility ?? null,
    referenceFilms: reference.reference,
    pairs: reference.pairs ?? [],
    film(id) {
      const film = Object.hasOwn(reference.films, id) ? reference.films[id] : undefined;
      return film ? { score: film[0], spread: film[1] } : null;
    },
  };
}

/**
 * From MovieLens' `links.csv` and the catalog: the catalog id of each MovieLens film, for the
 * ones the catalog has. They are matched by IMDb id.
 */
export function filmsByMovieId(
  links: string,
  catalog: readonly { id: string; imdbId: string | null }[],
): Map<string, string> {
  const byImdbId = new Map<string, string>();
  for (const film of catalog) {
    if (film.imdbId !== null && !byImdbId.has(film.imdbId)) byImdbId.set(film.imdbId, film.id);
  }
  const out = new Map<string, string>();
  for (const line of links.split('\n').slice(1)) {
    const [movieId, imdbId] = line.trim().split(',');
    const id = byImdbId.get(`tt${imdbId}`);
    if (movieId && id !== undefined) out.set(movieId, id);
  }
  return out;
}

/**
 * Reads the lines of MovieLens' `ratings.csv` and gives the ratings of one person at a time.
 * It relies on the file being ordered by person, as its README says, and stops if it is not.
 */
export async function* peopleFrom(
  lines: AsyncIterable<string>,
  films: ReadonlyMap<string, string>,
): AsyncGenerator<PersonRating[]> {
  const seen = new Set<string>();
  let current: string | null = null;
  let ofPerson: PersonRating[] = [];
  let number = 0;
  for await (const line of lines) {
    number += 1;
    if (number === 1 || line.trim() === '') continue;
    const [person, movieId, stars] = line.split(',');
    const rating = Number(stars);
    if (!person || !movieId || !stars || !Number.isFinite(rating)) {
      throw new Error(`line ${number} of the ratings is not a rating`);
    }
    if (person !== current) {
      if (seen.has(person))
        throw new Error(`the ratings are not ordered by person: line ${number}`);
      if (ofPerson.length > 0) yield ofPerson;
      seen.add(person);
      current = person;
      ofPerson = [];
    }
    ofPerson.push({ film: films.get(movieId) ?? null, rating });
  }
  if (ofPerson.length > 0) yield ofPerson;
}
