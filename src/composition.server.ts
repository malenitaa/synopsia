// The server side of the composition: what must not reach the browser, such as reading files.
// Endpoints in src/routes/ ask for what they need here.
import { answerCandidates, type CandidatesAnswer } from '#adapters/catalog-api/answer.ts';
import { loadCatalogIndex } from '#adapters/wikidata/catalog-file.ts';
import type { CatalogIndex } from '#domain/film-recognition.ts';

const CATALOG_FILE = process.env.CATALOG_FILE ?? 'data/catalog/films.json';

// Loaded on the first lookup and kept: the catalog only changes when it is rebuilt.
let catalog: { index: CatalogIndex | null } | undefined;

export function answerCatalogCandidates(body: unknown): CandidatesAnswer {
  catalog ??= { index: loadCatalogIndex(CATALOG_FILE) };
  return answerCandidates(catalog.index, body);
}
