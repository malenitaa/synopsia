// What a person brings from their export, before it is matched against the catalog.

/** Until it is matched against the catalog, a film is identified by title and year. */
export interface Film {
  title: string;
  /** Some unreleased films have no year. */
  year: number | null;
  /** The id IMDb gives the film (`tt…`), when the export brings it. */
  imdbId?: string;
}

/** Until the catalog is in place, two films are the same if title and year match. */
export const filmKey = (film: Film) => `${film.title}|${film.year ?? ''}`;

/** Rating scale of the source: each person is later read against their own use of it. */
export interface Scale {
  min: number;
  max: number;
  step: number;
}

export interface WatchedFilm extends Film {
  rating: number | null;
  liked: boolean;
  rewatches: number;
}

export interface History {
  source: 'letterboxd' | 'imdb';
  scale: Scale;
  watched: WatchedFilm[];
  watchlist: Film[];
}

/** Errors name files and expected columns, never the content of the file. */
export type ImportError =
  | { kind: 'unreadable-file'; file: string }
  | { kind: 'unreadable-zip' }
  | { kind: 'not-an-export' }
  | { kind: 'missing-columns'; file: string; missing: string[] }
  | { kind: 'invalid-value'; file: string; column: string; row: number }
  /** Loose files of the export that leave out others the history needs. */
  | { kind: 'missing-files'; files: string[] }
  /** A file that is none of what the field takes. */
  | { kind: 'unknown-file' }
  /** More than one export, or an export and a code, at once. */
  | { kind: 'several-exports' };

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
