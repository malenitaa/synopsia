// What comes out of crossing two histories without a model: counts and lists.
import { type Film, filmKey, type History, type WatchedFilm } from './history.ts';
import { onOwnScale } from './own-scale.ts';

export interface Counts {
  onlyA: number;
  both: number;
  onlyB: number;
  ratedByBoth: number;
  aHigher: number;
  equal: number;
  bHigher: number;
}

/** A film both people rated, with the ratings as they gave them. */
export interface BothRatings {
  film: Film;
  a: number;
  b: number;
}

const TOLERANCE = 1e-9;

const index = (h: History) => new Map(h.watched.map((w) => [filmKey(w), w]));

// A history can list a film twice (two rows of an export, or a code built by hand): every
// count is of films, not of rows, so none can go below zero.
function watchedByBoth(a: History, b: History): [WatchedFilm, WatchedFilm][] {
  const ofB = index(b);
  return [...index(a).values()].flatMap((wa): [WatchedFilm, WatchedFilm][] => {
    const wb = ofB.get(filmKey(wa));
    return wb ? [[wa, wb]] : [];
  });
}

/** "Who rates higher" compares the ratings as given, brought to the same scale. */
export function countFilms(a: History, b: History): Counts {
  const position = (h: History, r: number) => (r - h.scale.min) / (h.scale.max - h.scale.min);
  const common = watchedByBoth(a, b);
  const counts: Counts = {
    onlyA: index(a).size - common.length,
    both: common.length,
    onlyB: index(b).size - common.length,
    ratedByBoth: 0,
    aHigher: 0,
    equal: 0,
    bHigher: 0,
  };
  for (const [wa, wb] of common) {
    if (wa.rating === null || wb.rating === null) continue;
    counts.ratedByBoth++;
    const difference = position(a, wa.rating) - position(b, wb.rating);
    if (Math.abs(difference) < TOLERANCE) counts.equal++;
    else if (difference > 0) counts.aHigher++;
    else counts.bHigher++;
  }
  return counts;
}

/**
 * The ones `of` rated above their own mean or liked, and `other` has not seen. In a long
 * history many are rated and liked the same; `wouldLike` says how much `other` would probably
 * like each, and among those the ones `other` would like the most go first. A film with no
 * prediction goes after the ones with one.
 */
export function favoritesTheOtherHasNotSeen(
  of: History,
  other: History,
  howMany: number,
  wouldLike: (w: WatchedFilm) => number | null = () => null,
): WatchedFilm[] {
  const own = onOwnScale(of);
  const seenByOther = index(other);
  // A liked film with no rating goes after the rated ones: we know they liked it, not how much.
  const worth = (w: WatchedFilm) => (w.rating === null ? 0 : own(w.rating));
  const favorites = [...index(of).values()].filter(
    (w) => !seenByOther.has(filmKey(w)) && (w.liked || worth(w) > TOLERANCE),
  );
  const predicted = new Map(favorites.map((w) => [w, wouldLike(w) ?? -Infinity]));
  const byPrediction = (x: WatchedFilm, y: WatchedFilm) => {
    const px = predicted.get(x) as number;
    const py = predicted.get(y) as number;
    return px === py ? 0 : py > px ? 1 : -1;
  };
  return favorites
    .sort(
      (x, y) =>
        worth(y) - worth(x) ||
        Number(y.liked) - Number(x.liked) ||
        y.rewatches - x.rewatches ||
        byPrediction(x, y) ||
        x.title.localeCompare(y.title),
    )
    .slice(0, howMany);
}

interface OnOwnScale extends BothRatings {
  za: number;
  zb: number;
}

function ratedByBoth(a: History, b: History): OnOwnScale[] {
  const ownA = onOwnScale(a);
  const ownB = onOwnScale(b);
  return watchedByBoth(a, b).flatMap(([wa, wb]) =>
    wa.rating === null || wb.rating === null
      ? []
      : [
          {
            film: { title: wa.title, year: wa.year },
            a: wa.rating,
            b: wb.rating,
            za: ownA(wa.rating),
            zb: ownB(wb.rating),
          },
        ],
  );
}

const withoutScale = ({ film, a, b }: OnOwnScale): BothRatings => ({ film, a, b });

/** The ones both rated above their own mean, first the ones both liked the most. */
export function whereTheyAgree(a: History, b: History, howMany: number): BothRatings[] {
  return ratedByBoth(a, b)
    .filter((p) => p.za > TOLERANCE && p.zb > TOLERANCE)
    .sort(
      (x, y) =>
        Math.min(y.za, y.zb) - Math.min(x.za, x.zb) || x.film.title.localeCompare(y.film.title),
    )
    .slice(0, howMany)
    .map(withoutScale);
}

/**
 * The ones one person liked more than their mean and the other less, first the ones that
 * split them the most. If both liked it, it is not a clash even if one loves it more.
 */
export function whereTheyClash(a: History, b: History, howMany: number): BothRatings[] {
  const distance = (p: OnOwnScale) => Math.abs(p.za - p.zb);
  return ratedByBoth(a, b)
    .filter((p) => p.za * p.zb < -TOLERANCE)
    .sort((x, y) => distance(y) - distance(x) || x.film.title.localeCompare(y.film.title))
    .slice(0, howMany)
    .map(withoutScale);
}
