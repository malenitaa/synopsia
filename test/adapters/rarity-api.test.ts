import { describe, expect, it } from 'vitest';
import { answerLabels } from '#adapters/labels-api/answer.ts';
import { httpLabels } from '#adapters/labels-api/http-labels.ts';
import { LABELS_PATH, MAX_IDS, readLabelsRequest } from '#adapters/labels-api/protocol.ts';
import { answerRarity, type RarityFile } from '#adapters/rarity-api/answer.ts';
import { httpRarity } from '#adapters/rarity-api/http-rarity.ts';
import { RARITY_PATH, readRarityResponse } from '#adapters/rarity-api/protocol.ts';

const FILE: RarityFile = {
  citation: 'MovieLens',
  people: 1000,
  minFilms: 3,
  minPeople: 20,
  counts: { 'directors:Q1': 40, 'cast:Q2': 25 },
};
const label = (id: string) => ({ Q1: 'A Director' })[id];

describe('the table of how common a match is, between server and browser', () => {
  it('given the file, when it is served, then the browser gets the counts and nothing else', async () => {
    const answer = answerRarity(FILE);
    expect(answer).toEqual({
      status: 200,
      body: { people: 1000, minFilms: 3, minPeople: 20, counts: FILE.counts },
    });
    const asked: string[] = [];
    const read = await httpRarity(async (url) => {
      asked.push(String(url));
      return Response.json(answer.body);
    }).load();
    expect(read).toEqual({ ok: true, value: answer.body });
    expect(asked).toEqual([RARITY_PATH]);
  });

  it('given no file or a broken answer, when it is asked for, then it says the table is not available', async () => {
    expect(answerRarity(null)).toEqual({ status: 503, body: { error: 'rarity-unavailable' } });
    const body = { people: 1000, minFilms: 3, minPeople: 20, counts: { 'directors:Q1': 40 } };
    expect(readRarityResponse(body)).not.toBeNull();
    expect(readRarityResponse({ ...body, counts: { 'genres:Q1': 40 } })).toBeNull();
    expect(readRarityResponse({ ...body, counts: { 'directors:Q1': 4000 } })).toBeNull();
    expect(readRarityResponse({ ...body, people: 0 })).toBeNull();
    const down = httpRarity(async () => new Response(null, { status: 503 }));
    expect(await down.load()).toEqual({ ok: false, error: { kind: 'rarity-unavailable' } });
  });
});

describe('the names of the people a comparison shows', () => {
  it('given some Wikidata ids, when the browser asks for their names, then they go in the body and an id with no name is left out', async () => {
    const sent: { url: string; init: RequestInit | undefined }[] = [];
    const names = await httpLabels(async (url, init) => {
      sent.push({ url: String(url), init });
      return Response.json(answerLabels(JSON.parse(String(init?.body)), label).body);
    }).names(['Q1', 'Q2']);
    expect([...names]).toEqual([['Q1', 'A Director']]);
    expect(sent[0]?.url).toBe(LABELS_PATH);
    expect(sent[0]?.init?.method).toBe('POST');
  });

  it('given a request that is not a short list of ids, when the server reads it, then it refuses it', () => {
    expect(readLabelsRequest({ ids: ['Q1'] })).toEqual(['Q1']);
    expect(readLabelsRequest({ ids: ['Q1', 'nolan'] })).toBeNull();
    expect(
      readLabelsRequest({ ids: Array.from({ length: MAX_IDS + 1 }, (_, i) => `Q${i}`) }),
    ).toBeNull();
    // Nothing about the person can come along, not even by mistake.
    expect(readLabelsRequest({ ids: ['Q42'], username: 'someone', rating: 4.5 })).toBeNull();
    expect(readLabelsRequest({ ids: ['Q42'] })).toEqual(['Q42']);
    expect(answerLabels('nonsense', label)).toEqual({
      status: 400,
      body: { error: 'invalid-request' },
    });
  });

  it('given no ids or a server that fails, when names are asked for, then there are none and nothing breaks', async () => {
    let calls = 0;
    const empty = await httpLabels(async () => {
      calls += 1;
      return Response.json({});
    }).names([]);
    expect(empty.size).toBe(0);
    expect(calls).toBe(0);
    const down = await httpLabels(async () => {
      throw new Error('offline');
    }).names(['Q1']);
    expect(down.size).toBe(0);
  });
});
