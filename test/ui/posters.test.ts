import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import { BANDS } from '#domain/film-pair.ts';
import type { Film } from '#domain/history.ts';
import { pairPoster, postersAtTheEnds, postersAtTheTop } from '#ui/posters.ts';

const film = (title: string): Film => ({ title, year: 2000 });
const catalog = (id: string, tmdbId: string | null): CatalogFilm => ({
  id,
  title: id,
  otherTitles: [],
  year: 2000,
  imdbId: null,
  tmdbId,
  directors: [],
  cast: [],
  countries: [],
  composers: [],
  genres: [],
});

describe('posters next to a list of films', () => {
  const known = new Map<string, CatalogFilm>([
    ['A', catalog('Q1', '11')],
    ['B', catalog('Q2', null)],
    ['C', catalog('Q3', '33')],
    ['D', catalog('Q4', '44')],
  ]);
  const catalogOf = (f: Film) => known.get(f.title);

  it('takes the first and the last film of the list that have a poster', () => {
    const rows = ['A', 'B', 'C', 'D', 'E'].map(film);
    expect(postersAtTheEnds(rows, catalogOf)).toEqual([
      { id: 'Q1', title: 'A' },
      { id: 'Q4', title: 'D' },
    ]);
  });

  it('skips the films without a poster or not in the catalog, and never takes one twice', () => {
    expect(postersAtTheEnds(['B', 'C', 'E'].map(film), catalogOf)).toEqual([
      { id: 'Q3', title: 'C' },
    ]);
    expect(postersAtTheEnds(['B', 'E'].map(film), catalogOf)).toEqual([]);
    expect(postersAtTheEnds([], catalogOf)).toEqual([]);
  });

  it('has a file of the site for the poster of each film pair', () => {
    for (const band of BANDS) expect(existsSync(`static${pairPoster(band)}`)).toBe(true);
  });

  it('takes the first two films of a ranked list that have a poster, the ones most worth watching', () => {
    const rows = ['B', 'C', 'E', 'A', 'D'].map(film);
    expect(postersAtTheTop(rows, catalogOf)).toEqual([
      { id: 'Q3', title: 'C' },
      { id: 'Q1', title: 'A' },
    ]);
    expect(postersAtTheTop(['B', 'E'].map(film), catalogOf)).toEqual([]);
  });

  it('takes a poster once when two films of the list are the same one in the catalog', () => {
    const sameAsA = (f: Film) => known.get(f.title === 'A again' ? 'A' : f.title);
    expect(postersAtTheTop(['A', 'A again', 'C'].map(film), sameAsA)).toEqual([
      { id: 'Q1', title: 'A' },
      { id: 'Q3', title: 'C' },
    ]);
  });
});
