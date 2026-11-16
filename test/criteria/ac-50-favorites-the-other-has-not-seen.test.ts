import { describe, expect, it } from 'vitest';
import { favoritesTheOtherHasNotSeen } from '#domain/comparison.ts';
import { history } from '../fakes/histories.ts';

const A = history([
  ['Shared', 5],
  ['Average', 3],
  ['Weak', 1],
  ['Favorite', 5],
  ['Good', 4],
  ['Liked and unrated', null, { liked: true }],
  ['Just watched', null],
]);
const B = history([['Shared', 2]]);

describe('AC-50 · favorites of one the other has not seen', () => {
  it('given two profiles, when the favorites the other has not seen are asked for, then the ones rated above their mean or liked come out, from highest to lowest', () => {
    expect(favoritesTheOtherHasNotSeen(A, B, 10).map((w) => w.title)).toEqual([
      'Favorite',
      'Good',
      'Liked and unrated',
    ]);
  });

  it('given a limit, when the favorites are asked for, then no more than the limit come out', () => {
    expect(favoritesTheOtherHasNotSeen(A, B, 1).map((w) => w.title)).toEqual(['Favorite']);
  });

  it('given the other has seen everything, when the favorites are asked for, then the list is empty', () => {
    expect(favoritesTheOtherHasNotSeen(B, A, 10)).toEqual([]);
  });
});
