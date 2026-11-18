import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import { seededRandom } from '#adapters/random/seeded-random.ts';
import { amongPairs, pairsTable, shareOfPairsBelow } from '#domain/among-pairs.ts';
import { type Compatibility, compatibility } from '#domain/compatibility.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';

// The compatibilities of the reference pairs run evenly from 40% to 80%.
const TABLE = Array.from({ length: 101 }, (_, i) => 0.4 + 0.004 * i);
const at = (estimate: number, low: number, high: number): Compatibility => ({
  estimate,
  interval: { low, high, level: 0.9 },
});

describe('AC-53 · where the pair falls among pairs', () => {
  it('given a compatibility and the compatibilities of the reference pairs, when the result is shown, then it says what share of those pairs is less compatible', () => {
    const place = amongPairs(at(0.72, 0.7, 0.74), TABLE);
    expect(place?.estimate).toBeCloseTo(0.8, 9);
    expect(shareOfPairsBelow(0.3, TABLE)).toBe(0);
    expect(shareOfPairsBelow(0.9, TABLE)).toBe(1);
    expect(en.compare.amongPairs(0.8, 0.75, 0.85)).toContain('80% of pairs');
    expect(es.compare.amongPairs(0.8, 0.75, 0.85)).toContain('80 % de los pares');
  });

  it('given a compatibility with a wide interval, when the result is shown, then the share is given for both ends of the interval', () => {
    const place = amongPairs(at(0.6, 0.45, 0.75), TABLE);
    expect(place?.interval.low).toBeCloseTo(0.125, 9);
    expect(place?.interval.high).toBeCloseTo(0.875, 9);
    expect(place?.interval.level).toBe(0.9);
    expect(en.compare.amongPairs(0.5, 0.125, 0.875)).toBe(
      'More compatible than 50% of pairs: somewhere between 13% and 88%.',
    );
    expect(es.compare.amongPairs(0.5, 0.125, 0.875)).toBe(
      'Más compatibles que el 50 % de los pares: en algún punto entre el 13 % y el 88 %.',
    );
    // With both ends in the same place there is no range to give.
    expect(en.compare.amongPairs(0.8, 0.801, 0.799)).toBe('More compatible than 80% of pairs.');
  });

  it('given the average pair of the reference population, when the result is shown, then it falls near the middle', () => {
    const random = seededRandom(3);
    const estimates = Array.from({ length: 5000 }, () => 0.5 + 0.2 * (random.next() - 0.5));
    const table = pairsTable(estimates);
    expect(table).toHaveLength(101);
    expect(table[0]).toBe(Math.min(...estimates));
    expect(table[100]).toBe(Math.max(...estimates));
    expect(shareOfPairsBelow(0.5, table)).toBeGreaterThan(0.45);
    expect(shareOfPairsBelow(0.5, table)).toBeLessThan(0.55);
  });

  it('given no table of pairs, when the result is shown, then there is no place to give', () => {
    expect(amongPairs(at(0.6, 0.5, 0.7), [])).toBeNull();
  });
});

// Built by `npm run population` from MovieLens 32M, which is not in the repo or in CI: there
// this check is skipped, and it runs where the dataset was built.
const FILE = 'data/population/reference.json';
const reference: ReferencePopulation | null = existsSync(FILE)
  ? JSON.parse(readFileSync(FILE, 'utf8'))
  : null;

describe.skipIf(reference === null)('AC-53 · on the reference population', () => {
  it('given the average pair of MovieLens 32M, when the result is shown, then it falls near the middle', () => {
    if (!reference) return;
    const population = asPopulation(reference);
    expect(population.pairs).toHaveLength(101);
    const settings = population.compatibility;
    if (!settings) throw new Error('the population file has no compatibility settings');
    // A pair with nothing in common yet, starting where the average pair does.
    const average = compatibility(
      { agreements: 0, disagreements: 0 },
      { mean: population.baseAgreement, strength: settings.strength },
    );
    const place = amongPairs(average, population.pairs);
    expect(place?.estimate).toBeGreaterThan(0.35);
    expect(place?.estimate).toBeLessThan(0.65);
    // With nothing in common the share reads as a wide range.
    expect((place?.interval.high ?? 0) - (place?.interval.low ?? 0)).toBeGreaterThan(0.5);
  });
});
