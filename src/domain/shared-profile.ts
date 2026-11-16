// What a person chooses to share with another: only their watchlist, or their history with ratings.
import type { History } from './history.ts';

export type CodeLevel = 'watchlist' | 'history';

export interface SharedProfile {
  level: CodeLevel;
  history: History;
}

export type CodeError =
  | { kind: 'unreadable-code' }
  | { kind: 'unknown-version'; version: number }
  | { kind: 'invalid-code' };

export interface CodeContents {
  inWatchlist: number;
  watched: number;
  rated: number;
  includesRatings: boolean;
}

/** Keeps in the history only what belongs to the chosen level. */
export function trimToLevel(history: History, level: CodeLevel): History {
  return level === 'history' ? history : { ...history, watched: [] };
}

/** What the person receiving the code will see, to show it before sharing. */
export function codeContents(history: History, level: CodeLevel): CodeContents {
  const { watched, watchlist } = trimToLevel(history, level);
  const rated = watched.filter((w) => w.rating !== null).length;
  return {
    inWatchlist: watchlist.length,
    watched: watched.length,
    rated,
    includesRatings: rated > 0,
  };
}
