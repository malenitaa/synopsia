import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import { compareTaste } from '#domain/compare-taste.ts';
import { filmKey } from '#domain/history.ts';
import { en } from '#ui/i18n/en.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

const reference: ReferencePopulation = JSON.parse(
  readFileSync('test/fixtures/population/reference.json', 'utf8'),
);
const population = asPopulation(reference);
const REFERENCE_FILMS = reference.reference.map((id) =>
  catalogFilm(id, id, 2000, { genres: [id.endsWith('1') ? 'Q-drama' : 'Q-horror'] }),
);

/** A history of rated films and where each one is in the catalog. */
function person(rated: [title: string, rating: number, genre: string][]) {
  const h = history(rated.map(([title, rating]) => [title, rating, { liked: rating === 5 }]));
  const films = new Map(
    rated.map(([title, , genre]) => [
      filmKey({ title, year: 2000 }),
      catalogFilm(`Q-${title}`, title, 2000, { genres: [genre] }),
    ]),
  );
  return { history: h, films };
}

// Someone who rates dramas at the top of the scale and horror at the bottom.
const lovesDrama = (name: string) =>
  person(
    Array.from({ length: 20 }, (_, i): [string, number, string] =>
      i % 2 ? [`${name} drama ${i}`, 5, 'Q-drama'] : [`${name} horror ${i}`, 1, 'Q-horror'],
    ),
  );

const compare = (a: ReturnType<typeof person>, b: ReturnType<typeof person>) =>
  compareTaste(a.history, b.history, { a: a.films, b: b.films }, population, REFERENCE_FILMS, 10);

describe('AC-23 · bridge film', () => {
  it('given a film only one watched and the model predicts the other will love, when the result is shown, then it shows up as the bridge film with its interval', () => {
    const mine = person([
      ['Scary', 5, 'Q-horror'],
      ['Moving', 5, 'Q-drama'],
      ['Dull', 1, 'Q-horror'],
    ]);
    const bridge = compare(mine, lovesDrama('Their'))?.bridges.forB;
    expect(bridge?.film.title).toBe('Moving');
    const p = bridge?.prediction;
    expect(p?.estimate).toBeGreaterThan(0);
    expect(p?.interval.low).toBeLessThan(p?.estimate ?? 0);
    expect(p?.interval.high).toBeGreaterThan(p?.estimate ?? 0);
    // In the stars of the person who would watch it, within their scale.
    expect(bridge?.stars?.interval.low).toBeGreaterThanOrEqual(0.5);
    expect(bridge?.stars?.interval.high).toBeLessThanOrEqual(5);
  });

  it('given favorites of each that the other is predicted to love, when the result is shown, then each person gets a bridge film of their own', () => {
    const mine = lovesDrama('My');
    const theirs = person([
      ['Their slasher', 5, 'Q-horror'],
      ['Their epic', 5, 'Q-drama'],
      ['Their bore', 1, 'Q-horror'],
    ]);
    // I love dramas and have not seen theirs; they love dramas too and have not seen mine.
    const bridges = compare(mine, theirs)?.bridges;
    expect(bridges?.forA?.film.title).toBe('Their epic');
    expect(bridges?.forB?.film.title).toMatch(/^My drama /);
  });

  it('given favorites the other is predicted to dislike, when the result is shown, then there is no bridge film for either', () => {
    const mine = person([
      ['Scary', 5, 'Q-horror'],
      ['Scarier', 5, 'Q-horror'],
      ['Dull drama', 1, 'Q-drama'],
    ]);
    const theirs = person(
      Array.from({ length: 20 }, (_, i): [string, number, string] => [
        `Their drama ${i}`,
        i % 2 ? 5 : 4,
        'Q-drama',
      ]).concat(
        Array.from({ length: 10 }, (_, i): [string, number, string] => [
          `Their horror ${i}`,
          1,
          'Q-horror',
        ]),
      ),
    );
    // Mine are horror, which they rate at the bottom; theirs are dramas, which I rate at the bottom.
    const result = compare(mine, theirs);
    expect(result).not.toBeNull();
    expect(result?.bridges).toEqual({ forA: null, forB: null });
  });

  it('given a bridge film, when it is shown, then it says whose favorite it is and the range in stars', () => {
    expect(en.compare.bridge.yours(3.5, 3, 5)).toContain('between 3★ and 5★');
    expect(en.compare.bridge.theirs(4, 3.5, 5)).toContain('between 3.5★ and 5★');
  });
});
