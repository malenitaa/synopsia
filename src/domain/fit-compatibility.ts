// Chooses where the compatibility of a pair starts and how many films that start is worth, on
// films in common that the pair's profiles did not see. It runs offline over the reference
// population, never in the app.
import type { Population } from '#ports/population.ts';
import type { Random } from '#ports/random.ts';
import type { CatalogFilm } from './catalog.ts';
import type { HeldOutPerson } from './fit-taste.ts';
import { divisiveness } from './population.ts';
import {
  chancesAbove,
  type ProfileLine,
  type ProfilePriorSettings,
  predictedAgreement,
  referenceWeights,
  startFrom,
} from './profile-agreement.ts';
import { profileFrom, type TasteSettings } from './taste-profile.ts';

/** How many films in common the start can be worth. */
export const STRENGTHS = [4, 8, 16, 32, 64, 128, 256];
// Where the calibration table splits what the model said.
const BINS = [0, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 1];

interface Pair {
  profile: number | null;
  agreements: number;
  disagreements: number;
  /** Films in common that both held out for the test: did they agree, and how much it counts. */
  hidden: { weight: number; agree: number }[];
}

export interface CalibrationBin {
  /** What the model said, on average, for the hidden films in this bin. */
  said: number;
  /** How often the pair agreed on them. */
  happened: number;
  weight: number;
}

/**
 * Pairs of held-out people with enough films in common. A film both kept for the test is
 * hidden and is what gets predicted; a film neither kept for it is evidence, as films in
 * common are in the app. The profiles learn only from the seen ratings. Half the pairs, drawn
 * with `random`, choose the line and the strength; the other half say how well they do.
 */
export function fitCompatibility(
  people: readonly HeldOutPerson[],
  population: Population,
  taste: TasteSettings,
  reference: readonly CatalogFilm[],
  random: Random,
  options: { minInCommon: number },
) {
  const weights = referenceWeights(reference, population);
  const chances = people.map((person) =>
    chancesAbove(profileFrom(person.seen, population, taste), reference, population),
  );
  const ratings = people.map((person) => {
    const byFilm = new Map<string, { value: number; test: boolean }>();
    for (const { film, value } of [...person.seen, ...person.validation]) {
      byFilm.set(film.id, { value, test: false });
    }
    for (const { film, value } of person.test) byFilm.set(film.id, { value, test: true });
    return byFilm;
  });
  const weightOf = (id: string) => {
    const film = population.film(id);
    return film ? divisiveness(film.spread, population.typicalSpread) : 1;
  };

  const tune: Pair[] = [];
  const evaluate: Pair[] = [];
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = ratings[i] as Map<string, { value: number; test: boolean }>;
      const b = ratings[j] as Map<string, { value: number; test: boolean }>;
      const [few, many] = a.size <= b.size ? [a, b] : [b, a];
      let inCommon = 0;
      const pair: Pair = { profile: null, agreements: 0, disagreements: 0, hidden: [] };
      for (const [film, one] of few) {
        const other = many.get(film);
        if (!other) continue;
        inCommon += 1;
        // A film on the mean of one of them is no evidence either way.
        if (one.value === 0 || other.value === 0) continue;
        const weight = weightOf(film);
        const agree = one.value > 0 === other.value > 0 ? 1 : 0;
        if (one.test && other.test) pair.hidden.push({ weight, agree });
        else if (!one.test && !other.test) {
          pair.agreements += weight * agree;
          pair.disagreements += weight * (1 - agree);
        }
      }
      if (inCommon < options.minInCommon || pair.hidden.length === 0) continue;
      pair.profile = predictedAgreement(
        chances[i] as Float64Array,
        chances[j] as Float64Array,
        weights,
      );
      (random.next() < 0.5 ? tune : evaluate).push(pair);
    }
  }
  if (tune.length === 0 || evaluate.length === 0) {
    throw new Error(`no pairs with ${options.minInCommon} films in common to fit on`);
  }

  const line = fitLine(tune);
  let strength = STRENGTHS[0] as number;
  let best = Number.POSITIVE_INFINITY;
  for (const candidate of STRENGTHS) {
    const settings = { line, strength: candidate };
    const error = brier(tune, (pair) =>
      posterior(pair, startFrom(pair.profile, settings).mean, candidate),
    );
    if (error < best) {
      best = error;
      strength = candidate;
    }
  }
  const settings: ProfilePriorSettings = { line, strength };
  const said = (pair: Pair) => posterior(pair, startFrom(pair.profile, settings).mean, strength);
  const base = population.baseAgreement;
  const calibration = calibrate(evaluate, said);
  const hiddenWeight = calibration.reduce((sum, bin) => sum + bin.weight, 0);
  return {
    settings,
    evaluation: {
      pairs: evaluate.length,
      hidden: evaluate.reduce((sum, pair) => sum + pair.hidden.length, 0),
      brier: brier(evaluate, said),
      baseBrier: brier(evaluate, () => base),
      flatBrier: brier(evaluate, (pair) => posterior(pair, base, strength)),
      calibration,
      calibrationError:
        calibration.reduce((sum, bin) => sum + bin.weight * Math.abs(bin.said - bin.happened), 0) /
        hiddenWeight,
    },
  };
}

/** Weighted least squares of agreement on hidden films against what the profiles predicted. */
function fitLine(pairs: readonly Pair[]): ProfileLine {
  let weight = 0;
  let x = 0;
  let y = 0;
  for (const pair of pairs) {
    if (pair.profile === null) continue;
    for (const hidden of pair.hidden) {
      weight += hidden.weight;
      x += hidden.weight * pair.profile;
      y += hidden.weight * hidden.agree;
    }
  }
  const profileMean = x / weight;
  const agreementMean = y / weight;
  let together = 0;
  let apart = 0;
  for (const pair of pairs) {
    if (pair.profile === null) continue;
    for (const hidden of pair.hidden) {
      together += hidden.weight * (pair.profile - profileMean) * (hidden.agree - agreementMean);
      apart += hidden.weight * (pair.profile - profileMean) ** 2;
    }
  }
  return { profileMean, agreementMean, slope: apart === 0 ? 0 : together / apart };
}

/** The mean of the Beta posterior: the start, worth `strength` films, moved by the evidence. */
function posterior(pair: Pair, start: number, strength: number): number {
  return (strength * start + pair.agreements) / (strength + pair.agreements + pair.disagreements);
}

/** Weighted squared error of what was said for each hidden film. Lower is better. */
function brier(pairs: readonly Pair[], said: (pair: Pair) => number): number {
  let squares = 0;
  let weight = 0;
  for (const pair of pairs) {
    const p = said(pair);
    for (const hidden of pair.hidden) {
      squares += hidden.weight * (p - hidden.agree) ** 2;
      weight += hidden.weight;
    }
  }
  return squares / weight;
}

function calibrate(pairs: readonly Pair[], said: (pair: Pair) => number): CalibrationBin[] {
  const bins = BINS.slice(1).map(() => ({ said: 0, happened: 0, weight: 0 }));
  for (const pair of pairs) {
    const p = said(pair);
    const at = BINS.findIndex((edge, k) => k > 0 && p < edge);
    const bin = bins[at < 0 ? bins.length - 1 : at - 1] as CalibrationBin;
    for (const hidden of pair.hidden) {
      bin.said += hidden.weight * p;
      bin.happened += hidden.weight * hidden.agree;
      bin.weight += hidden.weight;
    }
  }
  return bins
    .filter((bin) => bin.weight > 0)
    .map((bin) => ({
      said: bin.said / bin.weight,
      happened: bin.happened / bin.weight,
      weight: bin.weight,
    }));
}
