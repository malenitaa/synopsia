// What a group could watch together: the films that are on more than one watchlist.
import { type Film, filmKey, type Result } from './history.ts';

export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 6;

export interface GroupPick {
  film: Film;
  /** How many people of the group have it on their watchlist. */
  people: number;
}

export type GroupError = { kind: 'group-size'; min: number; max: number; people: number };

/**
 * The films at least two people want to watch, first the ones the most people want.
 * A film that only one person has is not a group pick, so it is left out.
 */
export function pickFromWatchlists(
  watchlists: readonly (readonly Film[])[],
): Result<GroupPick[], GroupError> {
  const people = watchlists.length;
  if (people < MIN_PEOPLE || people > MAX_PEOPLE) {
    return { ok: false, error: { kind: 'group-size', min: MIN_PEOPLE, max: MAX_PEOPLE, people } };
  }
  const picks = new Map<string, GroupPick>();
  for (const watchlist of watchlists) {
    // A person counts once per film, even if their list repeats it.
    const own = new Map(watchlist.map((film) => [filmKey(film), film]));
    for (const [key, film] of own) {
      const pick = picks.get(key);
      if (pick) pick.people++;
      else picks.set(key, { film: { title: film.title, year: film.year }, people: 1 });
    }
  }
  const shared = [...picks.values()]
    .filter((pick) => pick.people >= 2)
    .sort((a, b) => b.people - a.people || a.film.title.localeCompare(b.film.title));
  return { ok: true, value: shared };
}
