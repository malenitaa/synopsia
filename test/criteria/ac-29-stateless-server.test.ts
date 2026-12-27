import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerCandidates } from '#adapters/catalog-api/answer.ts';
import { answerFilmCard } from '#adapters/film-api/answer.ts';
import { answerLabels } from '#adapters/labels-api/answer.ts';
import { answerFilmsPage } from '#adapters/letterboxd-public/answer.ts';
import { fetchFilmsPage } from '#adapters/letterboxd-public/http-profile.ts';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import { answerCandidatePool, answerPopulation } from '#adapters/population-api/answer.ts';
import { answerShowtimes } from '#adapters/showtimes-api/answer.ts';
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

const IMPORT =
  /\b(?:import|export)\b[^'"]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]/g;

/** The files of src/ that a file imports. A package, or an asset such as the catalog, is not one. */
function importedBy(file: string): string[] {
  return [...readFileSync(file, 'utf8').matchAll(IMPORT)].flatMap((m) => {
    const path = m[1] ?? m[2] ?? '';
    if (!/\.(ts|svelte)$/.test(path)) return [];
    if (path.startsWith('#')) return [join('src', path.slice(1))];
    return path.startsWith('.') ? [join(dirname(file), path)] : [];
  });
}

/** These files and everything they import, one through another. */
function reachedFrom(roots: string[]): string[] {
  const seen = new Set(roots);
  // A set takes in what is added while it is walked, so this ends when nothing new comes up.
  for (const file of seen) for (const next of importedBy(file)) seen.add(next);
  return [...seen];
}

// What runs on the server when a request comes in: the endpoints, the pages it writes, and all
// they import. What reports an unexpected error is apart: it is the only place allowed to write
// a log line, and AC-30 checks what goes in it.
const SERVER_CODE = reachedFrom(
  ['src/composition.server.ts', 'src/hooks.server.ts', 'src/routes'].flatMap(files),
).filter((file) => file !== 'src/adapters/errors/report.ts');
const WRITES =
  /\bconsole\.|\b(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|mkdir|mkdirSync)\b|process\.(stdout|stderr)/;

describe('AC-29 · stateless server', () => {
  afterEach(() => vi.restoreAllMocks());

  it('given a full comparison, when it ends, then the server wrote no titles, ratings or usernames to disk or logs', async () => {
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
    answerLabels({ ids: ['Q1'] }, () => 'A Name');
    answerLabels({ ids: ['Q1'], username: 'someone' }, () => 'A Name');
    answerFilmCard('Q1', film, () => 'A Name', 'A synopsis');
    answerFilmCard('a title instead of an id', film, () => undefined, null);
    answerShowtimes({ updated: '2026-01-01', credits: [], cinemas: {}, films: [], missing: [] });
    answerShowtimes(null);
    // A profile that is there, one that is not, and a Letterboxd that cannot be reached.
    const page = '<li><div data-item-name="Known (2000)"></div><span class="rated-9"></span></li>';
    for (const send of [
      async () => new Response(page),
      async () => new Response('', { status: 404 }),
      async () => Promise.reject(new Error('someone')),
    ]) {
      const read = (user: string, n: number) => fetchFilmsPage(user, n, send);
      await answerFilmsPage({ username: 'someone', page: 1 }, () => true, read);
      await answerFilmsPage({ username: 'someone', page: 1 }, () => false, read);
      await answerFilmsPage({ username: 'someone', page: 1, rating: 4.5 }, () => true, read);
    }
    for (const spy of logged) expect(spy).not.toHaveBeenCalled();
  });

  it('given the code that answers requests, when it is read, then nothing in it writes to disk or to a log', () => {
    // One of each kind the walk has to reach: an endpoint, what answers it and what it reads.
    for (const file of [
      'src/routes/api/letterboxd/+server.ts',
      'src/adapters/letterboxd-public/answer.ts',
      'src/adapters/letterboxd-public/http-profile.ts',
      'src/adapters/letterboxd-public/rate-limit.ts',
      'src/adapters/catalog-api/answer.ts',
      'src/adapters/film-api/answer.ts',
      'src/adapters/labels-api/answer.ts',
      'src/adapters/population-api/answer.ts',
      'src/adapters/rarity-api/answer.ts',
      'src/adapters/showtimes-api/answer.ts',
      'src/adapters/similar-api/answer.ts',
      'src/adapters/tmdb/poster.ts',
      'src/adapters/sitedigo/read.ts',
      'src/adapters/cinemas/own-file.ts',
      'src/adapters/wikidata/catalog-file.ts',
    ]) {
      expect(SERVER_CODE).toContain(file);
    }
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
