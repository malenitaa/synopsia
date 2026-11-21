import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readImdbRatings } from '#adapters/imdb-export/read-ratings.ts';
import { en } from '#ui/i18n/en.ts';
import { importErrorMessage } from '#ui/messages.ts';

// Same header, separator and line endings as a real "Your Ratings" export; made-up films.
const FIXTURE = readFileSync('test/fixtures/imdb/ratings.csv');
const HEADER = readFileSync('test/fixtures/imdb/ratings.csv', 'utf8').split('\n')[0];
const read = (rows: string) => readImdbRatings(new TextEncoder().encode(`${HEADER}\n${rows}`));
const row = (id: string, rating: string, type = 'Movie', year = '2019') =>
  `${id},${rating},2025-01-02,Made-up film,Made-up film,https://www.imdb.com/title/${id},${type},7.0,100,${year},Drama,1000,2019-01-01,Someone\n`;

describe('AC-02 · IMDb export', () => {
  it('given an IMDb "Your Ratings" CSV, when it is read, then the ratings from 1 to 10 come out with the tt id of each film', () => {
    const r = readImdbRatings(FIXTURE);
    expect(r).toEqual({
      ok: true,
      value: {
        source: 'imdb',
        scale: { min: 1, max: 10, step: 1 },
        watched: [
          {
            title: 'The Lighthouse of the South',
            year: 2019,
            imdbId: 'tt9000001',
            rating: 8,
            liked: false,
            rewatches: 0,
          },
          {
            title: 'Fog, Again',
            year: 2021,
            imdbId: 'tt9000002',
            rating: 10,
            liked: false,
            rewatches: 0,
          },
          {
            title: 'A Film With "Quotes"',
            year: 1987,
            imdbId: 'tt9000003',
            rating: 3,
            liked: false,
            rewatches: 0,
          },
        ],
        watchlist: [],
      },
    });
  });

  it('leaves out series and episodes, and keeps a film once', () => {
    const r = read(
      row('tt9000001', '7') +
        row('tt9000001', '7') +
        row('tt9000004', '9', 'TV Series') +
        row('tt9000005', '9', 'TV Episode') +
        row('tt9000006', '6', 'TV Movie'),
    );
    expect(r.ok && r.value.watched.map((w) => w.imdbId)).toEqual(['tt9000001', 'tt9000006']);
  });

  it('says which columns are missing, and how to export from IMDb', () => {
    const r = readImdbRatings(
      new TextEncoder().encode('Const,Title,Year\ntt9000001,Made-up,2019\n'),
    );
    expect(r).toEqual({
      ok: false,
      error: {
        kind: 'missing-columns',
        file: 'the IMDb ratings file',
        missing: ['Your Rating', 'Title Type'],
      },
    });
    if (r.ok) return;
    const message = importErrorMessage(en, r.error, 'imdb');
    expect(message).toContain('Your Rating');
    expect(message).toContain('imdb.com');
    expect(message).not.toContain('Letterboxd');
  });

  it('points at the row of a rating, id or year it did not expect, without quoting it', () => {
    const at = (rows: string) => {
      const r = read(rows);
      return r.ok ? null : r.error;
    };
    const file = 'the IMDb ratings file';
    expect(at(row('tt9000001', '7') + row('tt9000002', '11'))).toEqual({
      kind: 'invalid-value',
      file,
      column: 'Your Rating',
      row: 3,
    });
    expect(at(row('tt9000001', '7.5'))).toMatchObject({ column: 'Your Rating', row: 2 });
    expect(at(row('nm9000001', '7'))).toMatchObject({ column: 'Const', row: 2 });
    expect(at(row('tt9000001', '7', 'Movie', '19'))).toMatchObject({ column: 'Year', row: 2 });
  });
});
