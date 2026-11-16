import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { history } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

const A = history([
  ['F1', 5],
  ['F2', 4],
  ['F3', 2],
  ['F4', 1],
]);
const B = history([
  ['F4', 5],
  ['F3', 2],
  ['F2', 1],
  ['F1', 4.5],
]);

describe('AC-21 · determinism', () => {
  // The compatibility has a closed form, so there is no seed: the same input is enough.
  it('given the same input and the same seed, when it is compared twice, then the result is identical', () => {
    const once = compatibility(evidenceFromFilmsInCommon(A, B), PROTOTYPE_PRIOR);
    const twice = compatibility(evidenceFromFilmsInCommon(A, B), PROTOTYPE_PRIOR);
    expect(twice).toEqual(once);
  });

  it('given the two people in the other order, when they are compared, then the result is the same', () => {
    expect(compatibility(evidenceFromFilmsInCommon(B, A), PROTOTYPE_PRIOR)).toEqual(
      compatibility(evidenceFromFilmsInCommon(A, B), PROTOTYPE_PRIOR),
    );
  });
});
