// How the group pick is shown: the first films as options to choose from, each a ticket with
// its poster and synopsis, and the rest as a plain list.
import type { GroupPick } from '#domain/group-watchlist.ts';

export const OPTIONS = 3;

export function topOptions(picks: readonly GroupPick[]): {
  options: GroupPick[];
  rest: GroupPick[];
} {
  return { options: picks.slice(0, OPTIONS), rest: picks.slice(OPTIONS) };
}
