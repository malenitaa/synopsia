import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon, filmWeights } from '#domain/compatibility.ts';
import { history } from '../fakes/histories.ts';
import {
  catalogIds,
  fakePopulation,
  PROTOTYPE_PRIOR,
  TYPICAL_SPREAD,
} from '../fakes/population.ts';

// The population says how a film does and how much it splits people. It does not say how many
// people watched it: there is nothing about rarity for the percentage to use.
const population = fakePopulation({
  Popular: { score: 0.9, spread: TYPICAL_SPREAD * 1.3 },
  Rare: { score: -0.4, spread: TYPICAL_SPREAD * 1.3 },
  'Popular and typical': { score: 0.5, spread: TYPICAL_SPREAD },
});
const weigh = filmWeights(
  population,
  catalogIds(['Popular', 'Rare', 'Popular and typical', 'Too rare for the population']),
);

const pairWith = (film: string) =>
  compatibility(
    evidenceFromFilmsInCommon(
      history([
        [film, 5],
        ['Other', 4],
        ['Low A', 1],
      ]),
      history([
        [film, 4.5],
        ['Other', 2],
        ['Low B', 0.5],
      ]),
      weigh,
    ),
    PROTOTYPE_PRIOR,
  );

describe('AC-19 · rarity does not move the percentage', () => {
  it('given two pairs that are equal except for the rarity of one film in common, with the same split of opinions, when they are compared, then the percentage is the same', () => {
    expect(pairWith('Rare')).toEqual(pairWith('Popular'));
  });

  it('given a film so rare that the population does not have it, when they are compared, then it counts as a typical film', () => {
    expect(pairWith('Too rare for the population')).toEqual(pairWith('Popular and typical'));
  });

  it('given a film that was not recognized in the catalog, when they are compared, then it counts as a typical film', () => {
    expect(pairWith('Not in the catalog')).toEqual(pairWith('Popular and typical'));
  });
});
