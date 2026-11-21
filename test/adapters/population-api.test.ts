import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import {
  answerCandidatePool,
  answerPopulation,
  FILMS_PER_PART,
} from '#adapters/population-api/answer.ts';
import { httpCandidatePool, httpPopulation } from '#adapters/population-api/http-population.ts';
import {
  CANDIDATE_POOL_PATH,
  POPULATION_PATH,
  readCandidatePoolResponse,
  readPopulationResponse,
} from '#adapters/population-api/protocol.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const reference: ReferencePopulation = JSON.parse(
  readFileSync('test/fixtures/population/reference.json', 'utf8'),
);
const CATALOG = new Map<string, CatalogFilm>(
  ['Q900001', 'Q900003', 'Q900005'].map((id) => [id, catalogFilm(id, `Film ${id}`, 2000)]),
);
const { taste: _taste, ...withoutTaste } = reference;
const { pairs: _pairs, ...withoutPairs } = reference;
const ok = answerPopulation(reference, (id) => CATALOG.get(id));

describe('the reference population over HTTP', () => {
  it('serves what the browser needs, with its citation, and the catalog films of the reference', () => {
    expect(ok.status).toBe(200);
    if (ok.status !== 200) return;
    expect(ok.body.citation).toBe(reference.citation);
    expect(ok.body.pairs).toEqual(reference.pairs);
    // A reference film the catalog does not have is left out.
    expect(ok.body.reference.map((f) => f.id)).toEqual(['Q900001', 'Q900003', 'Q900005']);
  });

  it('says it is unavailable without a population file or without its fitted settings', () => {
    expect(answerPopulation(null, (id) => CATALOG.get(id)).status).toBe(503);
    expect(answerPopulation(withoutTaste, (id) => CATALOG.get(id)).status).toBe(503);
    expect(answerPopulation(withoutPairs, (id) => CATALOG.get(id)).status).toBe(503);
  });

  it('reads back in the browser as the population the domain asks for', () => {
    const read = readPopulationResponse(JSON.parse(JSON.stringify(ok.body)));
    expect(read).not.toBeNull();
    expect(read?.population.film('Q900001')).toEqual({ score: 0.3, spread: 0.9 });
    expect(read?.population.film('Q-none')).toBeNull();
    expect(read?.population.baseAgreement).toBe(reference.summary.baseAgreement);
    expect(read?.population.taste).toEqual(reference.taste);
    expect(read?.population.compatibility).toEqual(reference.compatibility);
    expect(read?.reference).toHaveLength(3);
  });

  it('rejects an answer that is not a population', () => {
    if (ok.status !== 200) throw new Error('the fixture answers 200');
    const body = JSON.parse(JSON.stringify(ok.body));
    expect(readPopulationResponse(null)).toBeNull();
    expect(readPopulationResponse({ ...body, pairs: ['0.5'] })).toBeNull();
    expect(readPopulationResponse({ ...body, films: { Q1: ['0.1', 0.9] } })).toBeNull();
    expect(readPopulationResponse({ ...body, taste: { ...body.taste, noise: -1 } })).toBeNull();
    expect(readPopulationResponse({ ...body, reference: [{ id: 3 }] })).toBeNull();
    expect(readPopulationResponse({ ...body, compatibility: { strength: 32 } })).toBeNull();
  });

  it('loads over the network once it answers, and says unavailable when it does not', async () => {
    const asked: string[] = [];
    const answering: typeof fetch = async (url) => {
      asked.push(String(url));
      return Response.json(ok.body);
    };
    const loaded = await httpPopulation(answering).load();
    expect(loaded.ok).toBe(true);
    expect(asked).toEqual([POPULATION_PATH]);

    const down: typeof fetch = async () => Response.json({ error: 'x' }, { status: 503 });
    expect(await httpPopulation(down).load()).toEqual({
      ok: false,
      error: { kind: 'population-unavailable' },
    });
    const broken: typeof fetch = async () => {
      throw new Error('offline');
    };
    expect((await httpPopulation(broken).load()).ok).toBe(false);
  });
});

describe('the films recommendations come from, over HTTP', () => {
  const film = (id: string) => CATALOG.get(id);
  // Two films per part, so the three films of the fixture take two parts.
  const part = (n: number) => answerCandidatePool(reference, film, n, 2);

  it('serves the catalog films of the most rated films of the population, most rated first, a part at a time', () => {
    const first = part(0);
    const second = part(1);
    if (first.status !== 200 || second.status !== 200) throw new Error('both parts answer 200');
    // Only the ones the catalog has: Q900001, Q900003 and Q900005 here.
    expect(first.body).toMatchObject({ parts: 2 });
    expect(first.body.films.map((f) => f.id)).toEqual(['Q900001', 'Q900003']);
    expect(second.body.films.map((f) => f.id)).toEqual(['Q900005']);
  });

  it('keeps every part well under what a host lets one answer weigh', () => {
    expect(FILMS_PER_PART).toBeLessThanOrEqual(2500);
    const whole = answerCandidatePool(reference, film, 0);
    expect(whole.status === 200 && whole.body.parts).toBe(1);
  });

  it('rejects a part that does not exist', () => {
    for (const n of [2, -1, 1.5, Number.NaN]) expect(part(n).status, String(n)).toBe(400);
  });

  it('says it is unavailable without a population file or without its list of films', () => {
    const { popular: _popular, ...withoutPopular } = reference;
    expect(answerCandidatePool(null, film, 0).status).toBe(503);
    expect(answerCandidatePool(withoutPopular, film, 0).status).toBe(503);
  });

  it('reads back in the browser part by part, in order, and rejects an answer that is not one', async () => {
    const bodies = [part(0), part(1)].map((p) => JSON.parse(JSON.stringify(p.body)));
    expect(readCandidatePoolResponse(bodies[0])?.films.map((f) => f.id)).toEqual([
      'Q900001',
      'Q900003',
    ]);
    expect(readCandidatePoolResponse({ films: [{ id: 1 }], parts: 1 })).toBeNull();
    expect(readCandidatePoolResponse({ films: [], parts: 0 })).toBeNull();
    expect(readCandidatePoolResponse({ films: [] })).toBeNull();
    expect(readCandidatePoolResponse([])).toBeNull();

    const asked: string[] = [];
    const answering: typeof fetch = async (url) => {
      asked.push(String(url));
      return Response.json(bodies[String(url).endsWith('part=1') ? 1 : 0]);
    };
    const loaded = await httpCandidatePool(answering).load();
    expect(loaded.ok && loaded.value.map((f) => f.id)).toEqual(['Q900001', 'Q900003', 'Q900005']);
    expect(asked).toEqual([`${CANDIDATE_POOL_PATH}?part=0`, `${CANDIDATE_POOL_PATH}?part=1`]);
  });

  it('says unavailable when the first part or a later one cannot be had', async () => {
    const down: typeof fetch = async () => Response.json({}, { status: 503 });
    expect((await httpCandidatePool(down).load()).ok).toBe(false);
    const first = JSON.parse(JSON.stringify(part(0).body));
    const halfway: typeof fetch = async (url) =>
      String(url).endsWith('part=0') ? Response.json(first) : Response.json({}, { status: 503 });
    expect(await httpCandidatePool(halfway).load()).toEqual({
      ok: false,
      error: { kind: 'population-unavailable' },
    });
  });
});
