// The server side of the catalog lookup. It keeps nothing of what it is asked.
import type { CatalogFilm } from '#domain/catalog.ts';
import { type CatalogIndex, candidatesFor } from '#domain/film-recognition.ts';
import { readRequest } from './protocol.ts';

export type CandidatesAnswer =
  | { status: 200; body: { candidates: CatalogFilm[][] } }
  | { status: 400; body: { error: 'invalid-request' } }
  | { status: 503; body: { error: 'catalog-unavailable' } };

/** `index` is null when the catalog file could not be loaded. */
export function answerCandidates(index: CatalogIndex | null, body: unknown): CandidatesAnswer {
  const films = readRequest(body);
  if (!films) return { status: 400, body: { error: 'invalid-request' } };
  if (!index) return { status: 503, body: { error: 'catalog-unavailable' } };
  return { status: 200, body: { candidates: films.map((film) => candidatesFor(index, film)) } };
}
