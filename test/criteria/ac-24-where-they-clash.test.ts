import { describe, expect, it } from 'vitest';
import { whereTheyClash } from '#domain/comparison.ts';
import { history } from '../fakes/histories.ts';

// In stars, F1 to F4 differ by 2 points and F5 by none. But A rates high and B low:
// read on each one's scale, F1 to F4 are agreements and F5 is the clash.
const A = history([
  ['F1', 5],
  ['F2', 4.5],
  ['F3', 4],
  ['F4', 3.5],
  ['F5', 3],
]);
const B = history([
  ['F1', 3],
  ['F2', 2.5],
  ['F3', 2],
  ['F4', 1.5],
  ['F5', 3],
]);

describe('AC-24 · where they clash', () => {
  it('given films both watched, when the result is shown, then the film they differ on the most shows up', () => {
    const clashes = whereTheyClash(A, B, 10);
    expect(clashes).toEqual([{ film: { title: 'F5', year: 2000 }, a: 3, b: 3 }]);
  });

  it('given several clashes, when where they clash is asked for, then they go from largest to smallest and respect the limit', () => {
    const a = history([
      ['H1', 5],
      ['H2', 4],
      ['H3', 2],
      ['H4', 1],
    ]);
    const b = history([
      ['H1', 1],
      ['H2', 2],
      ['H3', 4],
      ['H4', 5],
    ]);
    expect(whereTheyClash(a, b, 10).map((c) => c.film.title)).toEqual(['H1', 'H4', 'H2', 'H3']);
    expect(whereTheyClash(a, b, 2)).toHaveLength(2);
  });

  it('given two people with the same order and different scales, when where they clash is asked for, then there are no clashes', () => {
    const high = history([
      ['G1', 5],
      ['G2', 4],
      ['G3', 3],
    ]);
    const low = history([
      ['G1', 3],
      ['G2', 2],
      ['G3', 1],
    ]);
    expect(whereTheyClash(high, low, 10)).toEqual([]);
  });
});
