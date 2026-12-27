import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import { lostFilms } from '#domain/catalog-changes.ts';

const film = (id: string, title: string, year: number | null): CatalogFilm => ({
  id,
  title,
  otherTitles: [],
  year,
  imdbId: null,
  tmdbId: null,
  directors: [],
  cast: [],
  countries: [],
  composers: [],
  genres: [],
});

const KEPT = film('Q1', 'Kept', 2000);
const reasons = (before: CatalogFilm[], after: CatalogFilm[]) =>
  lostFilms(before, after).map((lost) => [lost.before.id, lost.after?.id ?? null, lost.reason]);

describe('the films a rebuild of the catalog loses', () => {
  it('are none when nothing changed', () => {
    expect(lostFilms([KEPT], [KEPT])).toEqual([]);
  });

  it('include one that left the catalog', () => {
    expect(reasons([KEPT, film('Q2', 'Gone', 2008)], [KEPT])).toEqual([['Q2', null, 'left']]);
  });

  it('include one whose year changed', () => {
    expect(reasons([film('Q2', 'Moved', 2025)], [film('Q2', 'Moved', 2013)])).toEqual([
      ['Q2', 'Q2', 'year'],
    ]);
  });

  it('include one whose title changed', () => {
    expect(reasons([film('Q2', 'Before', 2000)], [film('Q2', 'After', 2000)])).toEqual([
      ['Q2', 'Q2', 'title'],
    ]);
  });

  it('include one that became ambiguous', () => {
    const one = film('Q2', 'Same', 2011);
    expect(reasons([one], [one, film('Q3', 'Same', 2011)])).toEqual([['Q2', 'Q2', 'ambiguous']]);
  });

  it('leave out one still found by its old title or by a year next to it', () => {
    expect(
      lostFilms(
        [film('Q2', 'Before', 2000), film('Q3', 'Festival', 2010)],
        [{ ...film('Q2', 'After', 2000), otherTitles: ['Before'] }, film('Q3', 'Festival', 2011)],
      ),
    ).toEqual([]);
  });

  it('leave out one that was not found before either', () => {
    expect(lostFilms([film('Q2', 'Same', 2011), film('Q3', 'Same', 2011)], [])).toEqual([]);
  });
});
