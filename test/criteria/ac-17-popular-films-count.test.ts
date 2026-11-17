import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon, filmWeights } from '#domain/compatibility.ts';
import { history } from '../fakes/histories.ts';
import {
  catalogIds,
  fakePopulation,
  PROTOTYPE_PRIOR,
  TYPICAL_SPREAD,
} from '../fakes/population.ts';

// Eight films nearly everyone likes: their ratings are a third as spread as a typical film.
const NOLAN = Array.from({ length: 8 }, (_, i) => `Nolan ${i}`);
const population = fakePopulation(
  Object.fromEntries(NOLAN.map((title) => [title, { score: 0.8, spread: TYPICAL_SPREAD / 3 }])),
);
const weigh = filmWeights(population, catalogIds(NOLAN));

// Each person also rated films the others did not watch, which set their own scale.
const person = (name: string, nolan: number, rest: number) =>
  history([
    ...NOLAN.map((title): [string, number] => [title, nolan]),
    ...Array.from({ length: 8 }, (_, i): [string, number] => [`Only ${name} ${i}`, rest]),
  ]);

const compare = (a: ReturnType<typeof history>, b: ReturnType<typeof history>) =>
  compatibility(evidenceFromFilmsInCommon(a, b, weigh), PROTOTYPE_PRIOR);

describe('AC-17 · popular films count', () => {
  it('given two people with 5 stars on every Nolan film and two who do not agree on Nolan, when they are compared, then the first pair gets more compatibility', () => {
    const agree = compare(person('A', 5, 2), person('B', 5, 2));
    const disagree = compare(person('C', 5, 2), person('D', 1, 4));
    expect(agree.estimate).toBeGreaterThan(disagree.estimate);
  });

  it('given a pair that only agrees on films nearly everyone likes, when they are compared, then those films still move the result', () => {
    const evidence = evidenceFromFilmsInCommon(person('A', 5, 2), person('B', 5, 2), weigh);
    // Each counts half a film, the least a film can count.
    expect(evidence).toEqual({ agreements: 4, disagreements: 0 });
    const nothingInCommon = compatibility({ agreements: 0, disagreements: 0 }, PROTOTYPE_PRIOR);
    expect(compatibility(evidence, PROTOTYPE_PRIOR).estimate).toBeGreaterThan(
      nothingInCommon.estimate,
    );
  });
});
