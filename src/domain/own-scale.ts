import type { History } from './history.ts';

/**
 * Reads a rating against how that person uses the scale: how many deviations above or below
 * their own mean. A 3 from someone who rates low is worth a 4.5 from someone who rates high.
 * If they rate everything the same there is nothing to tell apart, and everything is 0.
 */
export function ownScale(ratings: readonly number[]): (rating: number) => number {
  if (ratings.length === 0) return () => 0;
  const mean = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
  const deviation = Math.sqrt(
    ratings.reduce((sum, r) => sum + (r - mean) ** 2, 0) / ratings.length,
  );
  return (rating) => (deviation === 0 ? 0 : (rating - mean) / deviation);
}

/** The own scale of the person a history belongs to, from the films they rated. */
export function onOwnScale(history: History): (rating: number) => number {
  return ownScale(history.watched.flatMap((w) => (w.rating === null ? [] : [w.rating])));
}

/**
 * Back from the person's own scale to their stars, kept within the scale of their export.
 * Null when they rated nothing, or everything the same: there is no scale to go back to.
 */
export function fromOwnScale(history: History): ((value: number) => number) | null {
  const ratings = history.watched.flatMap((w) => (w.rating === null ? [] : [w.rating]));
  if (ratings.length === 0) return null;
  const mean = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
  const deviation = Math.sqrt(
    ratings.reduce((sum, r) => sum + (r - mean) ** 2, 0) / ratings.length,
  );
  if (deviation === 0) return null;
  const { min, max } = history.scale;
  return (value) => Math.min(max, Math.max(min, mean + value * deviation));
}
