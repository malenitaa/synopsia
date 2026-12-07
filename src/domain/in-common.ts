// What two people have in common: the directors and the cast members whose films both rated
// above their own mean, three times or more each. It counts films and estimates nothing: liking
// films with an actor in them is not the same as liking the actor, and a count does not claim
// it is. How common that is comes from counting the same among the people of MovieLens.
import type { CatalogFilm } from './catalog.ts';
import { filmKey, type History } from './history.ts';
import { onOwnScale } from './own-scale.ts';
import type { Estimate } from './taste-profile.ts';

/** Composers, countries and decades are left out: they mostly follow the director. */
export const KINDS = ['directors', 'cast'] as const;
export type Kind = (typeof KINDS)[number];
/** How many films of someone each person has to have rated above their own mean. */
export const MIN_FILMS = 3;

/** By `kind:id`, the catalog ids of the films a person rated above their own mean. */
export type Liked = ReadonlyMap<string, ReadonlySet<string>>;

/** How many of the reference people rated `minFilms` films of each person above their mean. */
export interface PeopleTable {
  readonly people: number;
  readonly minFilms: number;
  /** Fewer people than this are not in `counts`. */
  readonly minPeople: number;
  readonly counts: Readonly<Record<string, number>>;
}

/** A share of the reference people with its interval, or a bound when too few to keep. */
export type Share = Estimate | { readonly below: number };

export interface InCommon {
  readonly kind: Kind;
  readonly id: string;
  /** How many films of them each person rated above their own mean. */
  readonly films: { readonly a: number; readonly b: number };
  /** Which ones: the catalog ids behind each count, in order. */
  readonly liked: { readonly a: readonly string[]; readonly b: readonly string[] };
  /** Null without a table. */
  readonly share: Share | null;
}

export interface Favorite {
  readonly kind: Kind;
  readonly id: string;
  readonly films: number;
}

/** The directors and cast members of the rated films above the person's own mean. */
export function likedPeople(history: History, recognized: ReadonlyMap<string, CatalogFilm>): Liked {
  const own = onOwnScale(history);
  const liked = new Map<string, Set<string>>();
  for (const watched of history.watched) {
    if (watched.rating === null || own(watched.rating) <= 0) continue;
    const film = recognized.get(filmKey(watched));
    if (!film) continue;
    for (const kind of KINDS) {
      for (const id of new Set(film[kind])) {
        const key = `${kind}:${id}`;
        const films = liked.get(key) ?? new Set<string>();
        films.add(film.id);
        liked.set(key, films);
      }
    }
  }
  return liked;
}

// A Wilson interval: the share of a sample, with 90% of the chance inside it.
const Z90 = 1.6448536269514722;

export function shareOfPeople(count: number, people: number): Estimate {
  const p = count / people;
  const z2 = Z90 * Z90;
  const centre = (p + z2 / (2 * people)) / (1 + z2 / people);
  const half =
    (Z90 * Math.sqrt((p * (1 - p)) / people + z2 / (4 * people * people))) / (1 + z2 / people);
  return {
    estimate: p,
    interval: { low: Math.max(0, centre - half), high: Math.min(1, centre + half), level: 0.9 },
  };
}

const kindOf = (key: string) => key.slice(0, key.indexOf(':')) as Kind;
const idOf = (key: string) => key.slice(key.indexOf(':') + 1);
const byKey = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
const sorted = (ids: ReadonlySet<string> | undefined) => [...(ids ?? [])].sort(byKey);

/**
 * The people both rated `MIN_FILMS` films of or more above their own mean, up to `perKind`
 * of each kind, the most films rated high by both first. Someone who directs and acts in the
 * same films comes once, as a director.
 */
export function inCommon(
  a: Liked,
  b: Liked,
  table: PeopleTable | null,
  perKind: number,
): InCommon[] {
  const shared = [...a.keys()].flatMap((key) => {
    const ofA = a.get(key)?.size ?? 0;
    const ofB = b.get(key)?.size ?? 0;
    return ofA >= MIN_FILMS && ofB >= MIN_FILMS ? [{ key, ofA, ofB }] : [];
  });
  const directors = new Set(
    shared.filter((s) => kindOf(s.key) === 'directors').map((s) => idOf(s.key)),
  );
  const share = (key: string): Share | null => {
    if (!table) return null;
    const count = Object.hasOwn(table.counts, key) ? table.counts[key] : undefined;
    return count === undefined
      ? { below: table.minPeople / table.people }
      : shareOfPeople(count, table.people);
  };
  return KINDS.flatMap((kind) =>
    shared
      .filter((s) => kindOf(s.key) === kind && !(kind === 'cast' && directors.has(idOf(s.key))))
      .sort(
        (x, y) =>
          Math.min(y.ofA, y.ofB) - Math.min(x.ofA, x.ofB) ||
          y.ofA + y.ofB - (x.ofA + x.ofB) ||
          byKey(x.key, y.key),
      )
      .slice(0, perKind)
      .map((s) => ({
        kind,
        id: idOf(s.key),
        films: { a: s.ofA, b: s.ofB },
        liked: { a: sorted(a.get(s.key)), b: sorted(b.get(s.key)) },
        share: share(s.key),
      })),
  );
}

/**
 * The director and the cast member with the most films a person rated above their own mean,
 * with at least `MIN_FILMS` each. The cast member is never the director already given.
 */
export function favoritesOf(liked: Liked): { director: Favorite | null; cast: Favorite | null } {
  const top = (kind: Kind, skip?: string): Favorite | null => {
    let best: Favorite | null = null;
    for (const [key, films] of liked) {
      if (kindOf(key) !== kind || idOf(key) === skip || films.size < MIN_FILMS) continue;
      const id = idOf(key);
      if (!best || films.size > best.films || (films.size === best.films && id < best.id)) {
        best = { kind, id, films: films.size };
      }
    }
    return best;
  };
  const director = top('directors');
  return { director, cast: top('cast', director?.id) };
}
