import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon, filmWeights } from '#domain/compatibility.ts';
import { history } from '../fakes/histories.ts';
import {
  catalogIds,
  fakePopulation,
  PROTOTYPE_PRIOR,
  TYPICAL_SPREAD,
} from '../fakes/population.ts';

const population = fakePopulation({
  Divisive: { score: 0, spread: TYPICAL_SPREAD * 1.5 },
  Consensus: { score: 0.9, spread: TYPICAL_SPREAD * 0.6 },
  Extreme: { score: 0, spread: TYPICAL_SPREAD * 5 },
});
const weigh = filmWeights(population, catalogIds(['Divisive', 'Consensus', 'Extreme', 'Low']));

// Both love `film` and rate another one low, each a different one, so only `film` is shared.
const pairThatLoves = (film: string) =>
  [
    history([
      [film, 5],
      ['Low A', 1],
    ]),
    history([
      [film, 5],
      ['Low B', 1],
    ]),
  ] as const;
const evidenceOn = (film: string) => evidenceFromFilmsInCommon(...pairThatLoves(film), weigh);

describe('AC-18 · divisive films weigh more', () => {
  it('given a match on a divisive film and another on a consensus film, when they are compared, then both count and the divisive one counts more', () => {
    const divisive = evidenceOn('Divisive');
    const consensus = evidenceOn('Consensus');
    expect(divisive.agreements).toBeCloseTo(1.5, 6);
    expect(consensus.agreements).toBeCloseTo(0.6, 6);
    expect(consensus.agreements).toBeGreaterThan(0);

    const nothing = compatibility({ agreements: 0, disagreements: 0 }, PROTOTYPE_PRIOR).estimate;
    const withConsensus = compatibility(consensus, PROTOTYPE_PRIOR).estimate;
    const withDivisive = compatibility(divisive, PROTOTYPE_PRIOR).estimate;
    expect(withConsensus).toBeGreaterThan(nothing);
    expect(withDivisive).toBeGreaterThan(withConsensus);
  });

  it('given a disagreement on a divisive film, when they are compared, then it also counts more', () => {
    const disagreeOn = (film: string) =>
      evidenceFromFilmsInCommon(
        history([
          [film, 5],
          ['Low A', 1],
        ]),
        history([
          [film, 1],
          ['High B', 5],
        ]),
        weigh,
      );
    expect(disagreeOn('Divisive').agreements).toBe(0);
    expect(disagreeOn('Divisive').disagreements).toBeCloseTo(1.5, 6);
    expect(disagreeOn('Consensus').disagreements).toBeCloseTo(0.6, 6);
  });

  it('given a film that splits people far more than any other, when they are compared, then it counts as two films at most', () => {
    expect(evidenceOn('Extreme').agreements).toBe(2);
  });

  it('given a weak signal on a divisive film, when they are compared, then the weight of the film multiplies the strength of the signals', () => {
    const watchedOnly = history([['Divisive', null]]);
    const [rated] = pairThatLoves('Divisive');
    // A film only watched counts a quarter, on a film that counts one and a half.
    expect(evidenceFromFilmsInCommon(watchedOnly, rated, weigh).agreements).toBeCloseTo(0.375, 6);
  });
});
