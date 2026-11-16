// What a history says about each film the person watched.
import { filmKey, type History } from './history.ts';
import { onOwnScale } from './own-scale.ts';

/**
 * How much a person liked a film, in deviations above or below their own mean, and how much
 * that reading counts. Zero means the film is on their mean: no opinion either way.
 */
export interface Opinion {
  value: number;
  weight: number;
}

/** The opinion on each watched film, by film key. A film with no rating has none. */
export function opinions(history: History): Map<string, Opinion> {
  const own = onOwnScale(history);
  const out = new Map<string, Opinion>();
  for (const watched of history.watched) {
    if (watched.rating === null) continue;
    out.set(filmKey(watched), { value: own(watched.rating), weight: 1 });
  }
  return out;
}
