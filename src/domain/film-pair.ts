// A film pair next to the compatibility, so the number reads as something. The band comes from
// where the pair falls among pairs, not from the percentage itself: nearly everyone sits
// between 45% and 80%, and the place spreads them out.
import type { PlaceAmongPairs } from './among-pairs.ts';

/** From the pairs that fight to the ones that never split, lowest first. */
export const BANDS = ['enemies', 'rivals', 'eitherWay', 'friends', 'inseparable'] as const;
export type Band = (typeof BANDS)[number];

// The share of pairs where each band ends; the last one takes the rest.
const ENDS = [0.15, 0.35, 0.65, 0.85];

export function bandOf(share: number): Band {
  const i = ENDS.findIndex((end) => share < end);
  return BANDS[i === -1 ? BANDS.length - 1 : i] as Band;
}

export type FilmPair =
  | { kind: 'one'; band: Band }
  | { kind: 'between'; from: Band; to: Band }
  | { kind: 'too-soon' };

/**
 * The band of the pair. When the ends of the interval fall in different bands it does not
 * pick one: two neighbouring bands are both named, and anything wider is too soon to tell.
 */
export function filmPair(place: PlaceAmongPairs): FilmPair {
  const from = bandOf(place.interval.low);
  const to = bandOf(place.interval.high);
  if (from === to) return { kind: 'one', band: from };
  if (BANDS.indexOf(to) - BANDS.indexOf(from) === 1) return { kind: 'between', from, to };
  return { kind: 'too-soon' };
}
