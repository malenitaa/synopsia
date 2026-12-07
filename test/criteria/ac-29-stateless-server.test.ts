import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerCandidates } from '#adapters/catalog-api/answer.ts';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import { answerCandidatePool, answerPopulation } from '#adapters/population-api/answer.ts';
import { answerSimilar, type SimilarTable } from '#adapters/similar-api/answer.ts';
import { buildIndex } from '#domain/film-recognition.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const INDEX = buildIndex([catalogFilm('Q1', 'Known', 2000)]);
const reference: ReferencePopulation = JSON.parse(
  readFileSync('test/fixtures/population/reference.json', 'utf8'),
);
const similar: SimilarTable = JSON.parse(
  readFileSync('test/fixtures/population/similar.json', 'utf8'),
);

function files(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap((name) => files(join(path, name)));
}

// What runs on the server when a request comes in. What reports an unexpected error is apart:
// it is the only place allowed to write a log line, and AC-30 checks what goes in it.
const SERVER_CODE = [
  'src/composition.server.ts',
  'src/hooks.server.ts',
  'src/routes',
  'src/adapters/catalog-api',
  'src/adapters/population-api',
  'src/adapters/similar-api',
].flatMap(files);
const WRITES =
  /\bconsole\.|\b(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|mkdir|mkdirSync)\b|process\.(stdout|stderr)/;

describe('AC-29 · stateless server', () => {
  afterEach(() => vi.restoreAllMocks());

  it('given a full comparison, when it ends, then the server wrote no titles, ratings or usernames to disk or logs', () => {
    const logged = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );
    const film = (id: string) => INDEX.byId.get(id);
    // Everything the pages ask for, and requests that should not have been sent.
    answerCandidates(INDEX, { films: [{ title: 'Known', year: 2000 }] });
    answerCandidates(INDEX, { films: [{ title: 'Known', year: 2000, rating: 4.5 }] });
    answerCandidates(null, 'not even an object');
    answerPopulation(reference, film);
    answerPopulation(null, film);
    answerCandidatePool(reference, film, 0);
    answerCandidatePool(reference, film, 99);
    answerSimilar('Q900001', similar, film, () => undefined);
    answerSimilar('a title instead of an id', similar, film, () => undefined);
    for (const spy of logged) expect(spy).not.toHaveBeenCalled();
  });

  it('given the code that answers requests, when it is read, then nothing in it writes to disk or to a log', () => {
    expect(SERVER_CODE.length).toBeGreaterThan(8);
    for (const file of SERVER_CODE) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(WRITES);
    }
  });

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

  it('given a film from an IMDb export, when it is looked up, then the request carries its title, its year and the id of the film, and nothing about the person', () => {
    const film = { title: 'Known', year: 2000, imdbId: 'tt9000001' };
    expect(answerCandidates(INDEX, { films: [film] }).status).toBe(200);
    const notAFilmId = [
      { ...film, imdbId: 'ur9000001' },
      { ...film, imdbId: 'tt' },
      { ...film, imdbId: `tt${'9'.repeat(40)}` },
      { ...film, imdbId: 9000001 },
      { ...film, imdbId: null },
      { ...film, rating: 8 },
    ];
    for (const bad of notAFilmId) {
      expect(answerCandidates(INDEX, { films: [bad] }).status, JSON.stringify(bad)).toBe(400);
    }
  });
});
