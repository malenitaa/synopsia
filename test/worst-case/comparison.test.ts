import { describe, expect, it } from 'vitest';
import { countFilms } from '#domain/comparison.ts';
import { compareHistories } from '../../src/composition.ts';
import { history } from '../fakes/histories.ts';

describe('worst case · comparing two histories', () => {
  it('given one history that lists the same title and year twice, when it is counted, then no count is negative', () => {
    // Two different films with the same title and year, or a code with a repeated row, make
    // "common" count both while the other side has one: onlyB = 1 - 2.
    const a = history([
      ['Same', 4],
      ['Same', 2],
    ]);
    const b = history([['Same', 4]]);
    const c = countFilms(a, b);
    expect(Object.values(c).every((n) => n >= 0)).toBe(true);
  });

  it('given two empty histories, when they are compared, then nothing throws and every list is empty', () => {
    const r = compareHistories(history([]), history([]));
    expect(r.agree).toEqual([]);
    expect(r.clash).toEqual([]);
  });

  it('given the same person on both sides, when they are compared, then nobody is left "only on one side"', () => {
    const h = history([
      ['A', 5],
      ['B', 3],
      ['C', null],
    ]);
    const c = countFilms(h, h);
    expect(c).toMatchObject({ onlyA: 0, onlyB: 0, both: 3, ratedByBoth: 2, equal: 2 });
  });

  it('given 10,000 films each, when they are compared, then it is quick', () => {
    const rows = (flip: boolean) =>
      Array.from({ length: 10_000 }, (_, i): [string, number] => [
        `F${i}`,
        flip ? 5.5 - ((i % 10) / 2 + 0.5) : (i % 10) / 2 + 0.5,
      ]);
    const t = Date.now();
    compareHistories(history(rows(false)), history(rows(true)));
    expect(Date.now() - t).toBeLessThan(3000);
  });

  it('given ratings all the same, when they are compared, then no NaN comes out', () => {
    const a = history([
      ['A', 3],
      ['B', 3],
      ['C', 3],
    ]);
    const b = history([
      ['A', 5],
      ['B', 1],
      ['C', 3],
    ]);
    const r = compareHistories(a, b);
    expect(JSON.stringify(r)).not.toMatch(/NaN|null,null/);
  });
});
