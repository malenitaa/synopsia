import { describe, expect, it } from 'vitest';
import { seededRandom } from '#adapters/random/seeded-random.ts';
import { rollDice } from '#domain/dice.ts';
import { catalogFilmOf, type FilmRecognition } from '#domain/film-recognition.ts';
import type { Film } from '#domain/history.ts';
import { en } from '#ui/i18n/en.ts';
import { diceErrorMessage } from '#ui/messages.ts';

const WATCHLIST: Film[] = [
  { title: 'Mañana será otro año', year: 2025 },
  { title: 'Ruta 40, ida y vuelta', year: 2020 },
  { title: 'Los otros de enfrente', year: 1999 },
  { title: 'Unreleased', year: null },
];

describe('AC-43 · Random Movie Picker', () => {
  it('given an imported watchlist, when the dice is rolled, then a film from the watchlist comes out', () => {
    const random = seededRandom(7);
    const picked = new Set<Film>();
    for (let i = 0; i < 200; i++) {
      const r = rollDice(WATCHLIST, random);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(WATCHLIST).toContain(r.value);
        picked.add(r.value);
      }
    }
    // With 200 rolls over 4 films, every one has to come out at some point.
    expect(picked.size).toBe(WATCHLIST.length);
  });

  it('given the same watchlist and the same seed, when the dice is rolled twice, then the same film comes out', () => {
    const rolls = (seed: number) => {
      const random = seededRandom(seed);
      return Array.from({ length: 20 }, () => rollDice(WATCHLIST, random));
    };
    expect(rolls(42)).toEqual(rolls(42));
    expect(rolls(42)).not.toEqual(rolls(43));
  });

  it('given an empty watchlist, when the dice is rolled, then the page explains how to fill it', () => {
    const r = rollDice([], seededRandom(1));
    expect(r).toEqual({ ok: false, error: { kind: 'empty-watchlist' } });
    if (r.ok) return;
    const message = diceErrorMessage(en, r.error);
    expect(message).toContain('watchlist');
    expect(message).toContain('Letterboxd');
    expect(message).toContain('export');
  });

  it('given a rolled film found in the catalog, when it is shown, then its catalog film is known, and not for one that was not found', () => {
    const lighthouse = {
      id: 'Q900001',
      title: 'Mañana será otro año',
      otherTitles: [],
      year: 2025,
      imdbId: null,
      tmdbId: '120',
      directors: ['Q910001'],
      cast: [],
      countries: [],
      composers: [],
      genres: [],
    };
    const recognition: FilmRecognition = {
      recognized: [{ film: { title: 'Mañana será otro año', year: 2025 }, catalog: lighthouse }],
      ambiguous: [],
      unrecognized: [{ title: 'Ruta 40, ida y vuelta', year: 2020 }],
    };
    expect(catalogFilmOf(recognition, { title: 'Mañana será otro año', year: 2025 })).toBe(
      lighthouse,
    );
    expect(
      catalogFilmOf(recognition, { title: 'Ruta 40, ida y vuelta', year: 2020 }),
    ).toBeUndefined();
    expect(catalogFilmOf(null, { title: 'Mañana será otro año', year: 2025 })).toBeUndefined();
  });
});
