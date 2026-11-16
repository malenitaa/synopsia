import { describe, expect, it } from 'vitest';
import { answerCandidates } from '#adapters/catalog-api/answer.ts';
import { buildIndex } from '#domain/film-recognition.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const INDEX = buildIndex([catalogFilm('Q1', 'Known', 2000)]);

describe('AC-29 · stateless server', () => {
  it.todo(
    'given a full comparison, when it ends, then the server wrote no titles, ratings or usernames to disk or logs',
  );

  it('given the server endpoints, when they receive a request with ratings, then they reject it', () => {
    const withRatings = [
      { films: [{ title: 'Known', year: 2000, rating: 4.5 }] },
      { films: [{ title: 'Known', year: 2000, liked: true }] },
      { films: [{ title: 'Known', year: 2000 }], ratings: [4.5] },
      { films: [{ title: 'Known', year: 2000 }], username: 'someone' },
    ];
    for (const body of withRatings) {
      expect(answerCandidates(INDEX, body), JSON.stringify(body)).toEqual({
        status: 400,
        body: { error: 'invalid-request' },
      });
    }
    expect(answerCandidates(INDEX, { films: [{ title: 'Known', year: 2000 }] }).status).toBe(200);
  });
});
