// Reads the "Your Ratings" CSV that IMDb exports, in the browser. The file never leaves the
// device.
import type { History, ImportError, Result, WatchedFilm } from '#domain/history.ts';
import { tableWithColumns } from '../csv.ts';

// IMDb names the download with a random id, so errors name the file by what it is.
const FILE = 'the IMDb ratings file';
const COLUMNS = ['Const', 'Your Rating', 'Title', 'Year', 'Title Type'] as const;
// Ratings of series, episodes and games come in the same file: they are not films.
const NOT_A_FILM = /series|episode|game/i;

export function readImdbRatings(csv: Uint8Array): Result<History, ImportError> {
  const r = tableWithColumns(new TextDecoder().decode(csv), COLUMNS);
  if (!r.ok && 'unreadable' in r)
    return { ok: false, error: { kind: 'unreadable-file', file: FILE } };
  if (!r.ok)
    return { ok: false, error: { kind: 'missing-columns', file: FILE, missing: r.missing } };

  const watched = new Map<string, WatchedFilm>();
  for (const [i, row] of r.table.rows.entries()) {
    if (NOT_A_FILM.test(row['Title Type'] ?? '')) continue;
    // Rows are counted as in a spreadsheet: row 1 is the header.
    const invalid = (column: string): Result<History, ImportError> => ({
      ok: false,
      error: { kind: 'invalid-value', file: FILE, column, row: i + 2 },
    });
    const id = row.Const ?? '';
    const rating = row['Your Rating'] ?? '';
    const year = row.Year ?? '';
    if (!/^tt\d+$/.test(id)) return invalid('Const');
    if (!/^([1-9]|10)$/.test(rating)) return invalid('Your Rating');
    if (year !== '' && !/^\d{4}$/.test(year)) return invalid('Year');
    if (watched.has(id)) continue;
    watched.set(id, {
      title: row.Title ?? '',
      year: year === '' ? null : Number(year),
      imdbId: id,
      rating: Number(rating),
      liked: false,
      rewatches: 0,
    });
  }

  return {
    ok: true,
    value: {
      source: 'imdb',
      scale: { min: 1, max: 10, step: 1 },
      watched: [...watched.values()],
      watchlist: [],
    },
  };
}
