import { describe, expect, it } from 'vitest';
import { whereTheyAgree, whereTheyClash } from '#domain/comparison.ts';
import { history } from '../fakes/histories.ts';

// A rates high and B low, almost in the same order. Only on F5 do they think differently.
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

describe('AC-51 · where they agree', () => {
  it('given two people with different scales, when where they agree is asked for, then the ones both rated above their own mean come out, with both ratings', () => {
    const agree = whereTheyAgree(A, B, 10);
    expect(agree.map((p) => p.film.title)).toEqual(['F1', 'F2']);
    expect(agree[0]).toMatchObject({ a: 5, b: 3 });
  });

  it('given a film they agree on, when where they clash is asked for, then it does not show up', () => {
    const agree = whereTheyAgree(A, B, 10).map((p) => p.film.title);
    const clash = whereTheyClash(A, B, 10).map((p) => p.film.title);
    expect(clash.filter((title) => agree.includes(title))).toEqual([]);
  });

  it('given a person who rates everything the same, when where they agree is asked for, then the list is empty', () => {
    const flat = history([
      ['F1', 4],
      ['F2', 4],
    ]);
    expect(whereTheyAgree(A, flat, 10)).toEqual([]);
  });
});
