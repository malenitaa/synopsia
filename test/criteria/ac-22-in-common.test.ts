import { describe, expect, it } from 'vitest';
import type { CatalogFilm } from '#domain/catalog.ts';
import { filmKey } from '#domain/history.ts';
import {
  favoritesOf,
  inCommon,
  type Liked,
  likedPeople,
  type PeopleTable,
  shareOfPeople,
} from '#domain/in-common.ts';
import { en } from '#ui/i18n/en.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

type Row = [title: string, rating: number | null, credits: Partial<CatalogFilm>];

/** A history and the catalog film of each of its films. */
function person(rows: Row[]) {
  const h = history(rows.map(([title, rating]) => [title, rating]));
  const films = new Map(
    rows.map(([title, , credits]) => [
      filmKey({ title, year: 2000 }),
      catalogFilm(`Q-${title}`, title, 2000, credits),
    ]),
  );
  return likedPeople(h, films);
}

/** `count` films rated `rating`, each directed by `director` and with `cast`. */
const films = (
  prefix: string,
  count: number,
  rating: number,
  credits: Partial<CatalogFilm>,
): Row[] => Array.from({ length: count }, (_, i): Row => [`${prefix} ${i}`, rating, credits]);

const TABLE: PeopleTable = {
  people: 200_000,
  minFilms: 3,
  minPeople: 20,
  counts: { 'directors:Q-nolan': 4000, 'directors:Q-villeneuve': 1000, 'cast:Q-murphy': 600 },
};

describe('AC-22 · what two people have in common', () => {
  it('given a history, when the people of its films are read, then only the films rated above the person’s own mean count', () => {
    const liked = person([
      ...films('Loved', 3, 5, { directors: ['Q-nolan'] }),
      ...films('Disliked', 3, 1, { directors: ['Q-nolan'] }),
      ...films('Unrated', 3, null as unknown as number, { directors: ['Q-nolan'] }),
    ]);
    expect(liked.get('directors:Q-nolan')?.size).toBe(3);
  });

  it('given two profiles with a director high on both, when the result is shown, then it says how many films of each and what percentage of the population has them that high', () => {
    const a = person([
      ...films('A Nolan', 5, 5, { directors: ['Q-nolan'] }),
      ...films('A low', 6, 1, {}),
    ]);
    const b = person([
      ...films('B Nolan', 3, 4.5, { directors: ['Q-nolan'] }),
      ...films('B low', 4, 1, {}),
    ]);
    const [match, ...rest] = inCommon(a, b, TABLE, 3);
    expect(rest).toEqual([]);
    expect(match?.kind).toBe('directors');
    expect(match?.id).toBe('Q-nolan');
    expect(match?.films).toEqual({ a: 5, b: 3 });
    // 4,000 of 200,000 people have 3 or more Nolan films rated above their own mean.
    const share = match?.share;
    if (!share || 'below' in share) throw new Error('expected a share');
    expect(share.estimate).toBeCloseTo(0.02, 9);
    expect(share.interval.low).toBeLessThan(0.02);
    expect(share.interval.high).toBeGreaterThan(0.02);
    expect(en.compare.matches.share(0.02, 0.019, 0.021)).toContain('2% of people');
  });

  it('given a match, when the result is shown, then it carries which films each of them rated above their own mean, to name them behind the count', () => {
    const a = person([
      ...films('A Nolan', 3, 5, { directors: ['Q-nolan'] }),
      ...films('A low', 4, 1, { directors: ['Q-nolan'] }),
    ]);
    const b = person([
      ...films('B Nolan', 4, 4.5, { directors: ['Q-nolan'] }),
      ...films('B low', 4, 1, {}),
    ]);
    const [match] = inCommon(a, b, TABLE, 3);
    expect(match?.liked.a).toEqual(['Q-A Nolan 0', 'Q-A Nolan 1', 'Q-A Nolan 2']);
    expect(match?.liked.b).toEqual(['Q-B Nolan 0', 'Q-B Nolan 1', 'Q-B Nolan 2', 'Q-B Nolan 3']);
    expect(match?.films).toEqual({ a: 3, b: 4 });
  });

  it('given a director one of them rated high fewer than three times, when the matches are read, then it is not one', () => {
    const a = person(
      films('A Nolan', 5, 5, { directors: ['Q-nolan'] }).concat(films('A low', 5, 1, {})),
    );
    const b = person(
      films('B Nolan', 2, 5, { directors: ['Q-nolan'] }).concat(films('B low', 5, 1, {})),
    );
    expect(inCommon(a, b, TABLE, 3)).toEqual([]);
  });

  it('given several matches, when they are ordered, then the ones with the most films rated high by both go first, and no more than the limit of each kind', () => {
    const credits = (directors: string[], cast: string[]) => ({ directors, cast });
    const each = (who: string): Row[] => [
      ...films(`${who} Nolan`, 6, 5, credits(['Q-nolan'], ['Q-murphy'])),
      ...films(`${who} Villeneuve`, 4, 5, credits(['Q-villeneuve'], ['Q-chalamet'])),
      ...films(`${who} Gerwig`, 3, 5, credits(['Q-gerwig'], [])),
      ...films(`${who} low`, 13, 1, {}),
    ];
    const matches = inCommon(person(each('A')), person(each('B')), TABLE, 2);
    expect(matches.map((m) => `${m.kind}:${m.id}`)).toEqual([
      'directors:Q-nolan',
      'directors:Q-villeneuve',
      'cast:Q-murphy',
      'cast:Q-chalamet',
    ]);
    // Not in the table: fewer than its 20 people of 200,000 have it.
    expect(matches[3]?.share).toEqual({ below: 20 / 200_000 });
  });

  it('given someone who directs and acts in the same films, when the matches are read, then they come once, as a director', () => {
    const each = (who: string) =>
      person([
        ...films(`${who} Tarantino`, 4, 5, { directors: ['Q-tarantino'], cast: ['Q-tarantino'] }),
        ...films(`${who} low`, 4, 1, {}),
      ]);
    expect(inCommon(each('A'), each('B'), TABLE, 3).map((m) => `${m.kind}:${m.id}`)).toEqual([
      'directors:Q-tarantino',
    ]);
  });

  it('given a history, when the favorites side by side are asked for, then each is the director and the cast member with the most films rated high, once each', () => {
    const liked = person([
      ...films('Eastwood', 5, 5, { directors: ['Q-eastwood'], cast: ['Q-eastwood'] }),
      ...films('De Niro', 4, 5, { directors: ['Q-scorsese'], cast: ['Q-deniro'] }),
      ...films('low', 9, 1, {}),
    ]);
    expect(favoritesOf(liked)).toEqual({
      director: { kind: 'directors', id: 'Q-eastwood', films: 5 },
      cast: { kind: 'cast', id: 'Q-deniro', films: 4 },
    });
    const few: Liked = person([
      ...films('Once', 2, 5, { directors: ['Q-x'] }),
      ...films('low', 2, 1, {}),
    ]);
    expect(favoritesOf(few)).toEqual({ director: null, cast: null });
  });

  it('given a count of people, when its share is given, then it comes with its 90% interval', () => {
    const share = shareOfPeople(50, 1000);
    expect(share.estimate).toBe(0.05);
    expect(share.interval.low).toBeGreaterThan(0.03);
    expect(share.interval.high).toBeLessThan(0.07);
  });
});
