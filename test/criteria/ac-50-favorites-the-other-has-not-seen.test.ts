import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import { compareTaste } from '#domain/compare-taste.ts';
import { favoritesTheOtherHasNotSeen } from '#domain/comparison.ts';
import { filmKey, type WatchedFilm } from '#domain/history.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

const A = history([
  ['Shared', 5],
  ['Average', 3],
  ['Weak', 1],
  ['Favorite', 5],
  ['Good', 4],
  ['Liked and unrated', null, { liked: true }],
  ['Just watched', null],
]);
const B = history([['Shared', 2]]);

// Many films rated the top of the scale and liked, as in a long real history: all tied.
const TIED = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'];
const MANY_FAVORITES = history([
  ...TIED.map((title): [string, number, { liked: boolean }] => [title, 5, { liked: true }]),
  ['Low', 1],
]);
const NOBODY = history([]);

const reference: ReferencePopulation = JSON.parse(
  readFileSync('test/fixtures/population/reference.json', 'utf8'),
);
const population = asPopulation(reference);
const REFERENCE_FILMS = reference.reference.map((id) =>
  catalogFilm(id, id, 2000, { genres: [id.endsWith('1') ? 'Q-drama' : 'Q-horror'] }),
);

/** A history of rated films and where each one is in the catalog. */
function person(rated: [title: string, rating: number, genre: string, liked?: boolean][]) {
  const h = history(rated.map(([title, rating, , liked]) => [title, rating, { liked: !!liked }]));
  const films = new Map(
    rated.map(([title, , genre]) => [
      filmKey({ title, year: 2000 }),
      catalogFilm(`Q-${title}`, title, 2000, { genres: [genre] }),
    ]),
  );
  return { history: h, films };
}

describe('AC-50 · favorites of one the other has not seen', () => {
  it('given two profiles, when the favorites the other has not seen are asked for, then the ones rated above their mean or liked come out, from highest to lowest', () => {
    expect(favoritesTheOtherHasNotSeen(A, B, 10).map((w) => w.title)).toEqual([
      'Favorite',
      'Good',
      'Liked and unrated',
    ]);
  });

  it('given a limit, when the favorites are asked for, then no more than the limit come out', () => {
    expect(favoritesTheOtherHasNotSeen(A, B, 1).map((w) => w.title)).toEqual(['Favorite']);
  });

  it('given a history that lists a favorite twice, when the favorites are asked for, then it comes out once, as in the counts', () => {
    const twice = history([
      ['Home', 5],
      ['Home', 5],
      ['Low', 1],
    ]);
    expect(favoritesTheOtherHasNotSeen(twice, NOBODY, 10).map((w) => w.title)).toEqual(['Home']);
  });

  it('given the other has seen everything, when the favorites are asked for, then the list is empty', () => {
    expect(favoritesTheOtherHasNotSeen(B, A, 10)).toEqual([]);
  });

  it('given many favorites rated and liked the same, when how much the other would like each is known, then the ones they would like the most come first and the ones with no prediction last', () => {
    const wouldLike = (w: WatchedFilm) =>
      ({ Alpha: -1, Bravo: 0.2, Delta: 1.5, Echo: 0.7 })[w.title] ?? null;
    expect(
      favoritesTheOtherHasNotSeen(MANY_FAVORITES, NOBODY, 10, wouldLike).map((w) => w.title),
    ).toEqual(['Delta', 'Echo', 'Bravo', 'Alpha', 'Charlie']);
  });

  it('given many favorites rated and liked the same, when nothing says how much the other would like them, then they keep a stable order', () => {
    expect(favoritesTheOtherHasNotSeen(MANY_FAVORITES, NOBODY, 10).map((w) => w.title)).toEqual(
      TIED,
    );
  });

  it('given the other loves dramas and dislikes horror, when the tastes are compared, then the tied favorites they have not seen come out dramas first', () => {
    // The other person: twenty films, dramas at the top of the scale and horror at the bottom.
    const other = person(
      Array.from({ length: 20 }, (_, i): [string, number, string] =>
        i % 2 ? [`Their drama ${i}`, 5, 'Q-drama'] : [`Their horror ${i}`, 1, 'Q-horror'],
      ),
    );
    // Yours: tied favorites whose alphabetical order puts the horror first.
    const mine = person([
      ['Alpha horror', 5, 'Q-horror', true],
      ['Bravo horror', 5, 'Q-horror', true],
      ['Charlie drama', 5, 'Q-drama', true],
      ['Delta drama', 5, 'Q-drama', true],
      ['Low', 1, 'Q-horror'],
    ]);
    const result = compareTaste(
      mine.history,
      other.history,
      { a: mine.films, b: other.films },
      population,
      REFERENCE_FILMS,
      10,
    );
    expect(result?.favoritesOfA.map((w) => w.title)).toEqual([
      'Charlie drama',
      'Delta drama',
      'Alpha horror',
      'Bravo horror',
    ]);
    // Theirs, ordered by how much you would like them: you rated horror at the bottom too.
    expect(result?.favoritesOfB.map((w) => w.title).slice(0, 2)).toEqual([
      'Their drama 1',
      'Their drama 11',
    ]);
  });
});
