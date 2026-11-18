import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerSimilar, type SimilarTable } from '#adapters/similar-api/answer.ts';
import { httpSimilarFilms } from '#adapters/similar-api/http-similar.ts';
import { readSimilarResponse, similarPath } from '#adapters/similar-api/protocol.ts';
import type { CatalogFilm } from '#domain/catalog.ts';

const table: SimilarTable = JSON.parse(
  readFileSync('test/fixtures/population/similar.json', 'utf8'),
);
const labels: Record<string, string> = JSON.parse(
  readFileSync('test/fixtures/catalog/labels.json', 'utf8'),
);
const films: CatalogFilm[] = JSON.parse(readFileSync('test/fixtures/catalog/films.json', 'utf8'));
const catalog = new Map(films.map((f) => [f.id, f]));
const answer = (id: string, t: SimilarTable | null = table) =>
  answerSimilar(
    id,
    t,
    (x) => catalog.get(x),
    (x) => labels[x],
  );

describe('similar films over HTTP', () => {
  it('answers the similar films of a film, with what they share named, and the citation', () => {
    const ok = answer('Q900001');
    expect(ok.status).toBe(200);
    if (ok.status !== 200) return;
    expect(ok.body.film.id).toBe('Q900001');
    expect(ok.body.citation).toBe(table.citation);
    expect(ok.body.similar.map((s) => s.film.id)).toEqual(['Q900005', 'Q900002', 'Q900006']);
    expect(ok.body.similar[0]).toMatchObject({ raters: 512, agreed: 0.74 });
    expect(ok.body.similar[0]?.shared).toContainEqual({
      kind: 'countries',
      id: 'Q414',
      label: 'Argentina',
    });
  });

  it('says why it cannot answer: a wrong id, a film it does not know, no table', () => {
    expect(answer('Q900001 OR 1=1').status).toBe(400);
    expect(answer('Q123').status).toBe(404);
    expect(answer('Q900001', null).status).toBe(503);
  });

  it('reads back in the browser, and rejects an answer that is not one', async () => {
    const ok = answer('Q900001');
    if (ok.status !== 200) throw new Error('the fixture answers 200');
    const body = JSON.parse(JSON.stringify(ok.body));
    const read = readSimilarResponse(body);
    expect(read?.similar).toHaveLength(3);
    expect(read?.similar[0]?.shared.find((s) => s.kind === 'countries')?.label).toBe('Argentina');
    expect(
      readSimilarResponse({ ...body, similar: [{ film: body.film, similarity: 'x' }] }),
    ).toBeNull();
    expect(readSimilarResponse(null)).toBeNull();

    const asked: string[] = [];
    const answering: typeof fetch = async (url) => {
      asked.push(String(url));
      return Response.json(body);
    };
    expect((await httpSimilarFilms(answering).load('Q900001')).ok).toBe(true);
    expect(asked).toEqual([similarPath('Q900001')]);
    const missing: typeof fetch = async () => Response.json({}, { status: 404 });
    expect(await httpSimilarFilms(missing).load('Q900001')).toEqual({
      ok: false,
      error: { kind: 'similar-unavailable' },
    });
  });
});
