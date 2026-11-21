import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Film } from '#domain/history.ts';
import { PAIR_FILMS, postersAtTheEnds, postersAtTheTop } from '#ui/posters.ts';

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

  it('knows the catalog film of each film pair, so the pair can show its poster', () => {
    expect(PAIR_FILMS).toEqual({
      enemies: 'Q1121597',
      rivals: 'Q190956',
      eitherWay: 'Q471169',
      friends: 'Q171048',
      inseparable: 'Q127367',
    });
  });

  it('takes the first two films of a ranked list that have a poster, the ones most worth watching', () => {
    const rows = ['B', 'C', 'E', 'A', 'D'].map(film);
    expect(postersAtTheTop(rows, catalogOf)).toEqual([
      { id: 'Q3', title: 'C' },
      { id: 'Q1', title: 'A' },
    ]);
    expect(postersAtTheTop(['B', 'E'].map(film), catalogOf)).toEqual([]);
  });
});
