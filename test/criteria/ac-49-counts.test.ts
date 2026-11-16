import { describe, expect, it } from 'vitest';
import { countFilms } from '#domain/comparison.ts';
import { history, IMDB } from '../fakes/histories.ts';

const A = history([
  ['P1', 5],
  ['P2', 5],
  ['P3', 3],
  ['P4', 1],
  ['P5', 4],
  ['P6', 4],
  ['Only A 1', 5],
  ['Only A 2', 2],
  ['Only A 3', null],
]);
const B = history([
  ['P1', 3],
  ['P2', 2.5],
  ['P3', 2],
  ['P4', 3],
  ['P5', null],
  ['P6', 4],
  ['Only B 1', 4],
]);

describe('AC-49 · counts and who rates higher', () => {
  it('given two profiles, when the comparison is shown, then you see the films only one watched, both watched and only the other watched', () => {
    expect(countFilms(A, B)).toMatchObject({ onlyA: 3, both: 6, onlyB: 1 });
    expect(countFilms(B, A)).toMatchObject({ onlyA: 1, both: 6, onlyB: 3 });
  });

  it('given the films both watched, when they are counted, then you see who rates higher in how many', () => {
    // P5 does not count: one of the two did not rate it.
    expect(countFilms(A, B)).toMatchObject({ ratedByBoth: 5, aHigher: 3, equal: 1, bHigher: 1 });
  });

  it('given a Letterboxd history and an IMDb one, when they are counted, then 4.5 out of 5 equals 9 out of 10', () => {
    const letterboxd = history([
      ['X', 4.5],
      ['Y', 4],
    ]);
    const imdb = history(
      [
        ['X', 9],
        ['Y', 9],
      ],
      IMDB,
    );
    expect(countFilms(letterboxd, imdb)).toMatchObject({ aHigher: 0, equal: 1, bHigher: 1 });
  });

  it('given the same title with another year, when they are counted, then they are different films', () => {
    const a = history([['Suspiro', 4, { year: 1977 }]]);
    const b = history([['Suspiro', 4, { year: 2018 }]]);
    expect(countFilms(a, b)).toMatchObject({ onlyA: 1, both: 0, onlyB: 1 });
  });
});
