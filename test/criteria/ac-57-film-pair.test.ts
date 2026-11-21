import { describe, expect, it } from 'vitest';
import type { PlaceAmongPairs } from '#domain/among-pairs.ts';
import { BANDS, bandOf, filmPair } from '#domain/film-pair.ts';
import { en } from '#ui/i18n/en.ts';

const place = (estimate: number, low: number, high: number): PlaceAmongPairs => ({
  estimate,
  interval: { low, high, level: 0.9 },
});

describe('AC-57 · a film pair that matches the compatibility', () => {
  it('given where the pair falls among pairs, when the result is shown, then each band gives its film pair', () => {
    expect(bandOf(0.05)).toBe('enemies');
    expect(bandOf(0.25)).toBe('rivals');
    expect(bandOf(0.5)).toBe('eitherWay');
    expect(bandOf(0.75)).toBe('friends');
    expect(bandOf(0.95)).toBe('inseparable');
    for (const band of BANDS) {
      const pair = en.compare.pair.bands[band];
      expect(pair.who).not.toBe('');
      expect(pair.film).not.toBe('');
      expect(pair.how).not.toBe('');
    }
  });

  it('given any place among pairs, when its band is read, then there is one, and a higher place never gives a lower band', () => {
    let previous = 0;
    for (let i = 0; i <= 1000; i++) {
      const index = BANDS.indexOf(bandOf(i / 1000));
      expect(index).toBeGreaterThanOrEqual(previous);
      previous = index;
    }
    expect(bandOf(0)).toBe('enemies');
    expect(bandOf(1)).toBe('inseparable');
  });

  it('given an interval whose ends fall in different bands, when the pair is named, then it does not claim one band', () => {
    expect(filmPair(place(0.92, 0.88, 0.97))).toEqual({ kind: 'one', band: 'inseparable' });
    // The two ends in neighbouring bands: it names both.
    expect(filmPair(place(0.98, 0.84, 0.99))).toEqual({
      kind: 'between',
      from: 'friends',
      to: 'inseparable',
    });
    // Ends further apart than that say nothing yet.
    expect(filmPair(place(0.5, 0.01, 0.99))).toEqual({ kind: 'too-soon' });
  });
});
