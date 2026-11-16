import type { Random } from '#ports/random.ts';
import type { Film, Result } from './history.ts';

export type DiceError = { kind: 'empty-watchlist' };

/** Picks one film from the watchlist, all with the same probability. */
export function rollDice(watchlist: readonly Film[], random: Random): Result<Film, DiceError> {
  const picked = watchlist[Math.floor(random.next() * watchlist.length)];
  return picked ? { ok: true, value: picked } : { ok: false, error: { kind: 'empty-watchlist' } };
}
