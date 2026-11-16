import type { History, Scale, WatchedFilm } from '#domain/history.ts';

export const LETTERBOXD: Scale = { min: 0.5, max: 5, step: 0.5 };
export const IMDB: Scale = { min: 1, max: 10, step: 1 };

type Row = [title: string, rating: number | null, extra?: Partial<WatchedFilm>];

/** Synthetic history: every film is from the same year unless `extra` says otherwise. */
export function history(rows: Row[], scale: Scale = LETTERBOXD): History {
  return {
    source: scale === IMDB ? 'imdb' : 'letterboxd',
    scale,
    watched: rows.map(([title, rating, extra]) => ({
      title,
      year: 2000,
      rating,
      liked: false,
      rewatches: 0,
      ...extra,
    })),
    watchlist: [],
  };
}

/** Two people who rate `films` films the same way, half of them high and half low. */
export function twins(films: number): [History, History] {
  const rows: Row[] = Array.from({ length: films }, (_, i) => [`Film ${i}`, i % 2 === 0 ? 5 : 2]);
  return [history(rows), history(rows)];
}

/** Two people who rate `films` films the opposite way. */
export function opposites(films: number): [History, History] {
  const a: Row[] = Array.from({ length: films }, (_, i) => [`Film ${i}`, i % 2 === 0 ? 5 : 2]);
  const b: Row[] = Array.from({ length: films }, (_, i) => [`Film ${i}`, i % 2 === 0 ? 2 : 5]);
  return [history(a), history(b)];
}
