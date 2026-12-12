// Reads the Letterboxd export in the browser. The file never leaves the device.
import { unzipSync } from 'fflate';
import {
  type Film,
  filmKey,
  type History,
  type ImportError,
  type Result,
  type WatchedFilm,
} from '#domain/history.ts';
import { tableWithColumns } from '../csv.ts';

/** Relative path inside the export → content. Comes from a zip or an already unzipped folder. */
export type ExportFiles = Map<string, Uint8Array>;

const COLUMNS = {
  'watched.csv': ['Name', 'Year', 'Letterboxd URI'],
  'ratings.csv': ['Name', 'Year', 'Letterboxd URI', 'Rating'],
  'likes/films.csv': ['Name', 'Year', 'Letterboxd URI'],
  'diary.csv': ['Name', 'Year', 'Rating', 'Rewatch'],
  'watchlist.csv': ['Name', 'Year'],
} as const;

type ExportFile = keyof typeof COLUMNS;

/** The files of the export the history is read from, by their path inside it. */
export const EXPORT_FILES = Object.keys(COLUMNS) as ExportFile[];
type Row = Record<string, string>;

const RATINGS = new Set(['0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5']);

class ReadError extends Error {
  readonly detail: ImportError;
  constructor(detail: ImportError) {
    super(detail.kind);
    this.detail = detail;
  }
}

/** Whether a path inside the export is one of the files the history is read from. */
export function isExportFile(path: string): boolean {
  return EXPORT_FILES.some((file) => path === file || path.endsWith(`/${file}`));
}

// The export is a handful of CSVs well under a few megabytes. Only the files the history is read
// from are inflated, and a zip whose files would inflate past this in all is refused: a small zip
// built to fill memory cannot, whether with one file or with many that each look small.
// fflate inflates each file into a buffer of the size the zip declares, so a zip that declares
// less than it holds is cut there: the declared sizes are what bound the memory.
const MAX_INFLATED_BYTES = 50 * 1024 * 1024;

export function filesFromZip(zip: Uint8Array): Result<ExportFiles, ImportError> {
  try {
    let inflated = 0;
    const entries = unzipSync(zip, {
      filter: (entry) => {
        if (!isExportFile(entry.name)) return false;
        inflated += entry.originalSize;
        return inflated <= MAX_INFLATED_BYTES;
      },
    });
    if (inflated > MAX_INFLATED_BYTES) return { ok: false, error: { kind: 'unreadable-zip' } };
    const files: ExportFiles = new Map();
    for (const [path, content] of Object.entries(entries)) {
      if (!path.endsWith('/')) files.set(path, content);
    }
    return { ok: true, value: files };
  } catch {
    return { ok: false, error: { kind: 'unreadable-zip' } };
  }
}

export function readLetterboxdExport(files: ExportFiles): Result<History, ImportError> {
  try {
    return { ok: true, value: read(files) };
  } catch (e) {
    if (e instanceof ReadError) return { ok: false, error: e.detail };
    throw e;
  }
}

function read(files: ExportFiles): History {
  // The export can come with the files at the root or inside a folder. The shallowest
  // watched.csv wins, so it is not confused with the ones in deleted/ or orphaned/.
  const root = [...files.keys()]
    .filter(
      (p) => !p.startsWith('__MACOSX/') && (p === 'watched.csv' || p.endsWith('/watched.csv')),
    )
    .sort((a, b) => a.length - b.length)[0];
  if (root === undefined) throw new ReadError({ kind: 'not-an-export' });
  const prefix = root.slice(0, -'watched.csv'.length);

  const table = (file: ExportFile): Row[] => {
    const bytes = files.get(prefix + file);
    if (bytes === undefined) return [];
    const r = tableWithColumns(new TextDecoder().decode(bytes), COLUMNS[file]);
    if (!r.ok && 'unreadable' in r) throw new ReadError({ kind: 'unreadable-file', file });
    if (!r.ok) throw new ReadError({ kind: 'missing-columns', file, missing: r.missing });
    return r.table.rows;
  };

  const watched = new Map<string, WatchedFilm>();
  const byTitleAndYear = new Map<string, WatchedFilm>();
  const entry = (file: ExportFile, row: Row, i: number): WatchedFilm => {
    // Without a URI, two different films would share the empty key: the title and year stand in.
    const uri = row['Letterboxd URI'] ?? '';
    const id = uri !== '' ? uri : `no-uri|${filmKey(film(file, row, i))}`;
    const existing = watched.get(id);
    if (existing) return existing;
    const created: WatchedFilm = {
      ...film(file, row, i),
      rating: null,
      liked: false,
      rewatches: 0,
    };
    watched.set(id, created);
    byTitleAndYear.set(filmKey(created), created);
    return created;
  };

  for (const [i, row] of table('watched.csv').entries()) entry('watched.csv', row, i);
  for (const [i, row] of table('ratings.csv').entries()) {
    entry('ratings.csv', row, i).rating = rating('ratings.csv', row.Rating ?? '', i, false);
  }
  for (const [i, row] of table('likes/films.csv').entries()) {
    entry('likes/films.csv', row, i).liked = true;
  }
  // The diary has one URI per entry, not per film: it is matched by title and year.
  for (const [i, row] of table('diary.csv').entries()) {
    rating('diary.csv', row.Rating ?? '', i, true);
    if (row.Rewatch !== 'Yes') continue;
    const f = film('diary.csv', row, i);
    const w = byTitleAndYear.get(filmKey(f));
    if (w) w.rewatches++;
    else {
      const created: WatchedFilm = { ...f, rating: null, liked: false, rewatches: 1 };
      watched.set(`diary:${filmKey(f)}`, created);
      byTitleAndYear.set(filmKey(f), created);
    }
  }

  return {
    source: 'letterboxd',
    scale: { min: 0.5, max: 5, step: 0.5 },
    watched: [...watched.values()],
    watchlist: table('watchlist.csv').map((row, i) => film('watchlist.csv', row, i)),
  };
}

// Rows are counted as in a spreadsheet: row 1 is the header.
function film(file: ExportFile, row: Row, i: number): Film {
  const year = row.Year ?? '';
  if (year !== '' && !/^\d{4}$/.test(year)) {
    throw new ReadError({ kind: 'invalid-value', file, column: 'Year', row: i + 2 });
  }
  return { title: row.Name ?? '', year: year === '' ? null : Number(year) };
}

function rating(file: ExportFile, value: string, i: number, mayBeMissing: boolean) {
  if (value === '' && mayBeMissing) return null;
  if (!RATINGS.has(value)) {
    throw new ReadError({ kind: 'invalid-value', file, column: 'Rating', row: i + 2 });
  }
  return Number(value);
}
