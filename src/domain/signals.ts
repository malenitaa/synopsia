// What a history says about each film the person watched.
import { filmKey, type History, type WatchedFilm } from './history.ts';
import { onOwnScale } from './own-scale.ts';

/**
 * How much a person liked a film, in deviations above or below their own mean, and how much
 * that reading counts. Zero means the film is on their mean: no opinion either way.
 */
export interface Opinion {
  value: number;
  weight: number;
}

// Used when the person has no rated films of that kind to learn from.
const LIKE = 1;
const REWATCH = 0.8;
// Watching a film without rating or liking it says little: people mostly watch what they
// expect to like, so it leans positive and counts as a quarter of a rating.
const WATCHED_ONLY: Opinion = { value: 0.25, weight: 0.25 };

/**
 * The opinion on each watched film, by film key. A rating is read on the person's own scale.
 * Without a rating, a like or a rewatch is worth what this person's own rated and liked, or
 * rewatched, films average. The watchlist is not an opinion: wanting to watch is not liking.
 */
export function opinions(history: History): Map<string, Opinion> {
  const own = onOwnScale(history);
  const like = ownAverage(history, own, (w) => w.liked, LIKE);
  const rewatch = ownAverage(history, own, (w) => w.rewatches > 0, REWATCH);
  const out = new Map<string, Opinion>();
  for (const watched of history.watched) {
    out.set(filmKey(watched), opinion(watched, own, like, rewatch));
  }
  return out;
}

function opinion(
  watched: WatchedFilm,
  own: (rating: number) => number,
  like: number,
  rewatch: number,
): Opinion {
  if (watched.rating !== null) return { value: own(watched.rating), weight: 1 };
  if (watched.liked && watched.rewatches > 0) return { value: Math.max(like, rewatch), weight: 1 };
  if (watched.liked) return { value: like, weight: 1 };
  if (watched.rewatches > 0) return { value: rewatch, weight: 1 };
  return WATCHED_ONLY;
}

/**
 * The average, on the person's own scale, of their rated films of one kind. A like or a
 * rewatch is never read as negative: if that average is not above their mean, or there is no
 * such film, it falls back to `fallback`.
 */
function ownAverage(
  history: History,
  own: (rating: number) => number,
  ofKind: (watched: WatchedFilm) => boolean,
  fallback: number,
): number {
  const values = history.watched.flatMap((w) =>
    w.rating !== null && ofKind(w) ? [own(w.rating)] : [],
  );
  if (values.length === 0) return fallback;
  const average = values.reduce((sum, v) => sum + v, 0) / values.length;
  return average > 0 ? average : fallback;
}
