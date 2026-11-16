import { describe, expect, it } from 'vitest';
import { evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { filmKey } from '#domain/history.ts';
import { opinions } from '#domain/signals.ts';
import { history } from '../fakes/histories.ts';

const opinionOf = (h: ReturnType<typeof history>, title: string) =>
  opinions(h).get(filmKey({ title, year: 2000 }));

// Ratings 5, 5, 3, 1, 1: mean 3. The two liked ones are the 5s.
const RATER = history([
  ['Loved 1', 5, { liked: true }],
  ['Loved 2', 5, { liked: true }],
  ['Fine', 3],
  ['Bad 1', 1],
  ['Bad 2', 1],
  ['Liked, no rating', null, { liked: true }],
  ['Rewatched, no rating', null, { rewatches: 2 }],
  ['Just watched', null],
]);

describe('AC-09 · signal strength', () => {
  it('given a film with a like and no rating, when the profile is built, then it counts as a strong positive', () => {
    // As much as this person's own rated and liked films: the same value as their 5s.
    const liked = opinionOf(RATER, 'Liked, no rating');
    expect(liked).toEqual({ value: opinionOf(RATER, 'Loved 1')?.value, weight: 1 });
    expect(liked?.value).toBeGreaterThan(1);
  });

  it('given a like from someone with no rated and liked films, when the profile is built, then it counts as 1 deviation above their mean', () => {
    const noRatedLikes = history([
      ['A', 4],
      ['B', 2],
      ['Liked', null, { liked: true }],
    ]);
    expect(opinionOf(noRatedLikes, 'Liked')).toEqual({ value: 1, weight: 1 });
  });

  it('given a rewatch, when the profile is built, then it counts as a strong positive', () => {
    // This person has no rated and rewatched films: 0.8 deviations above their mean.
    expect(opinionOf(RATER, 'Rewatched, no rating')).toEqual({ value: 0.8, weight: 1 });

    const rewatcher = history([
      ['Seen twice', 5, { rewatches: 1 }],
      ['Other', 3],
      ['Bad', 1],
      ['Rewatched', null, { rewatches: 1 }],
    ]);
    expect(opinionOf(rewatcher, 'Rewatched')).toEqual({
      value: opinionOf(rewatcher, 'Seen twice')?.value,
      weight: 1,
    });
  });

  it('given a watched film with no rating or like, when the profile is built, then it counts as a weak positive', () => {
    expect(opinionOf(RATER, 'Just watched')).toEqual({ value: 0.25, weight: 0.25 });
  });

  it('given a rated film that is also liked or rewatched, when the profile is built, then the rating is what counts', () => {
    const h = history([
      ['Liked but low', 1, { liked: true, rewatches: 3 }],
      ['High', 5],
    ]);
    expect(opinionOf(h, 'Liked but low')?.value).toBeLessThan(0);
  });

  it('given someone whose liked films are rated below their mean, when the profile is built, then a like still counts as positive', () => {
    const h = history([
      ['Liked low', 1, { liked: true }],
      ['High', 5],
      ['Liked', null, { liked: true }],
    ]);
    expect(opinionOf(h, 'Liked')).toEqual({ value: 1, weight: 1 });
  });

  it('given a film liked and rewatched with no rating, when the profile is built, then it takes the stronger of the two', () => {
    const h = history([
      ['A', 4],
      ['B', 2],
      ['Both', null, { liked: true, rewatches: 1 }],
    ]);
    expect(opinionOf(h, 'Both')).toEqual({ value: 1, weight: 1 });
  });

  it('given a strong positive and a rating above the mean on the same film, when they are compared, then they agree with full weight', () => {
    const other = history([
      ['Liked, no rating', 5],
      ['Low', 1],
    ]);
    expect(evidenceFromFilmsInCommon(RATER, other)).toEqual({ agreements: 1, disagreements: 0 });
  });

  it('given a film one only watched and the other rated low, when they are compared, then they disagree with a quarter of the weight', () => {
    const other = history([
      ['Just watched', 1],
      ['High', 5],
    ]);
    expect(evidenceFromFilmsInCommon(RATER, other)).toEqual({ agreements: 0, disagreements: 0.25 });
  });

  it('given films on both watchlists, when they are compared, then they do not move compatibility', () => {
    const a = history([
      ['X', 5],
      ['Y', 1],
    ]);
    const b = history([
      ['X', 4],
      ['Y', 2],
    ]);
    const shared = [{ title: 'Wanted by both', year: 2020 }];
    expect(
      evidenceFromFilmsInCommon({ ...a, watchlist: shared }, { ...b, watchlist: shared }),
    ).toEqual(evidenceFromFilmsInCommon(a, b));
    expect(opinions({ ...a, watchlist: shared }).size).toBe(2);
  });
});
