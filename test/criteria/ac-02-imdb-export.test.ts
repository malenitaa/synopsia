import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readImdbRatings } from '#adapters/imdb-export/read-ratings.ts';
import { recognizeHistory } from '#domain/film-recognition.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { importErrorMessage } from '#ui/messages.ts';
import { catalogFilm, fakeCatalog } from '../fakes/catalog.ts';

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

  it('given a film whose IMDb title differs from the catalog one, when the export is looked up, then it is recognized by its tt id', async () => {
    const history = readImdbRatings(FIXTURE);
    if (!history.ok) throw new Error('the fixture could not be read');
    // The catalog knows the first film under another title and year, and has a second film
    // with the title and year of the export that is not the one rated.
    const rated = catalogFilm('Q1', 'South Light', 2020, { imdbId: 'tt9000001' });
    const namesake = catalogFilm('Q2', 'The Lighthouse of the South', 2019, {
      imdbId: 'tt9000099',
    });
    const r = await recognizeHistory(history.value, fakeCatalog([rated, namesake]));
    expect(r.ok && r.value.recognized.map((x) => [x.film.title, x.catalog.id])).toEqual([
      ['The Lighthouse of the South', 'Q1'],
    ]);
    expect(r.ok && r.value.ambiguous).toEqual([]);
  });

  it('given a tt id the catalog does not know, when the film is looked up, then title and year still find it', async () => {
    const history = readImdbRatings(FIXTURE);
    if (!history.ok) throw new Error('the fixture could not be read');
    const byTitle = catalogFilm('Q3', 'Fog, Again', 2021);
    const r = await recognizeHistory(history.value, fakeCatalog([byTitle]));
    expect(r.ok && r.value.recognized.map((x) => x.catalog.id)).toEqual(['Q3']);
  });

  it('given two catalog films with the same tt id, when the film is looked up, then it is set aside as ambiguous and not guessed', async () => {
    const history = readImdbRatings(FIXTURE);
    if (!history.ok) throw new Error('the fixture could not be read');
    const twins = [
      catalogFilm('Q4', 'One Cut', 1987, { imdbId: 'tt9000003' }),
      catalogFilm('Q5', 'Another Cut', 1987, { imdbId: 'tt9000003' }),
    ];
    const r = await recognizeHistory(history.value, fakeCatalog(twins));
    expect(r.ok && r.value.ambiguous.map((f) => f.imdbId)).toEqual(['tt9000003']);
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

it('rejects an IMDb file ending inside a quoted field', () => {
  const csv = 'Const,Your Rating,Title,Year,Title Type\ntt123,7,"Missing end,2020,Movie';
  expect(readImdbRatings(new TextEncoder().encode(csv))).toEqual({
    ok: false,
    error: { kind: 'unreadable-file', file: 'the IMDb ratings file' },
  });
});

it('says in both languages that the IMDb file is cut, with nothing of its content', () => {
  const error = { kind: 'unreadable-file', file: 'the IMDb ratings file' } as const;
  expect(importErrorMessage(en, error, 'imdb')).toBe(en.import.errors.imdbUnreadable);
  expect(importErrorMessage(es, error, 'imdb')).toBe(es.import.errors.imdbUnreadable);
  expect(importErrorMessage(es, error, 'imdb')).not.toContain('the IMDb ratings file');
});
