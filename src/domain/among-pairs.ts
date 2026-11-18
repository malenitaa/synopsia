// Where a pair falls among the pairs of the reference population. A compatibility of 58% is
// an average pair, but read alone it sounds low; next to it goes the share of pairs that are
// less compatible.
import type { Compatibility } from './compatibility.ts';

/** The share of reference pairs that are less compatible, with the same 90% interval. */
export interface PlaceAmongPairs {
  readonly estimate: number;
  readonly interval: { readonly low: number; readonly high: number; readonly level: 0.9 };
}

// The table keeps the compatibility at every hundredth of the pairs, from least to most.
const POINTS = 101;

/** The compatibilities at each percentile of the reference pairs, from the lowest to the highest. */
export function pairsTable(estimates: readonly number[]): number[] {
  const sorted = [...estimates].sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  return Array.from({ length: POINTS }, (_, i) => {
    const at = (i / (POINTS - 1)) * (sorted.length - 1);
    const below = Math.floor(at);
    const above = Math.min(sorted.length - 1, below + 1);
    const lower = sorted[below] as number;
    return lower + (at - below) * ((sorted[above] as number) - lower);
  });
}

/** The share of reference pairs below `value`, read between the points of the table. */
export function shareOfPairsBelow(value: number, table: readonly number[]): number {
  const last = table.length - 1;
  if (last < 1 || value <= (table[0] as number)) return 0;
  if (value >= (table[last] as number)) return 1;
  let i = 0;
  while ((table[i + 1] as number) <= value) i += 1;
  const from = table[i] as number;
  const to = table[i + 1] as number;
  return (i + (value - from) / (to - from)) / last;
}

/** Null when there is no table of pairs to compare with. */
export function amongPairs(
  compatibility: Compatibility,
  table: readonly number[],
): PlaceAmongPairs | null {
  if (table.length < 2) return null;
  return {
    estimate: shareOfPairsBelow(compatibility.estimate, table),
    interval: {
      low: shareOfPairsBelow(compatibility.interval.low, table),
      high: shareOfPairsBelow(compatibility.interval.high, table),
      level: 0.9,
    },
  };
}
