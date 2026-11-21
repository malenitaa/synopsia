// The server side of the composition: what must not reach the browser, such as reading files.
// Endpoints in src/routes/ ask for what they need here.
import { existsSync, readFileSync } from 'node:fs';
import { answerCandidates, type CandidatesAnswer } from '#adapters/catalog-api/answer.ts';
import { readJsonFile } from '#adapters/json-file.ts';
import { fetchFilmsPage } from '#adapters/letterboxd-public/http-profile.ts';
import type { ParsedFilmsPage } from '#adapters/letterboxd-public/parse-films.ts';
import { USERNAME } from '#adapters/letterboxd-public/read-profile.ts';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import {
  answerCandidatePool,
  answerPopulation,
  type CandidatePoolAnswer,
  type PopulationAnswer,
} from '#adapters/population-api/answer.ts';
import {
  answerSimilar,
  type SimilarAnswer,
  type SimilarTable,
} from '#adapters/similar-api/answer.ts';
import { loadCatalogIndex, readCatalog } from '#adapters/wikidata/catalog-file.ts';
import type { CatalogIndex } from '#domain/film-recognition.ts';
import { read } from '$app/server';
import shippedCatalog from '../catalog/films.json.gz?url';
import shippedLabels from '../catalog/labels.json.gz?url';
import shippedPopulation from '../movielens/reference.json.gz?url';
import shippedSimilar from '../movielens/similar.json.gz?url';

// The catalog ships with the app as an asset, so it is there on any host. CATALOG_FILE points
// to another one on disk instead, such as the small synthetic catalog of the end-to-end tests.
const CATALOG_FILE = process.env.CATALOG_FILE;
// The same goes for the reference data: it ships with the app, and each of these points to
// another file on disk instead.
const POPULATION_FILE = process.env.POPULATION_FILE;
const SIMILAR_FILE = process.env.SIMILAR_FILE;
const LABELS_FILE = process.env.LABELS_FILE;

/**
 * A JSON file from disk when `file` is set, or else the one that ships with the app. Null
 * when it is not there or cannot be read: the app has to work without it.
 */
async function loadJson<T>(file: string | undefined, shipped: string): Promise<T | null> {
  try {
    if (file) return existsSync(file) ? (readJsonFile(readFileSync(file)) as T | null) : null;
    return readJsonFile(new Uint8Array(await read(shipped).arrayBuffer())) as T | null;
  } catch {
    return null;
  }
}

async function loadCatalog(): Promise<CatalogIndex | null> {
  if (CATALOG_FILE) return loadCatalogIndex(CATALOG_FILE);
  try {
    return readCatalog(new Uint8Array(await read(shippedCatalog).arrayBuffer()));
  } catch {
    return null;
  }
}

// Loaded on the first lookup and kept: the catalog only changes when it is rebuilt.
let catalog: Promise<CatalogIndex | null> | undefined;
const catalogIndex = () => {
  catalog ??= loadCatalog();
  return catalog;
};

export async function answerCatalogCandidates(body: unknown): Promise<CandidatesAnswer> {
  return answerCandidates(await catalogIndex(), body);
}

// Loaded on the first request and kept, like the catalog.
let population: Promise<ReferencePopulation | null> | undefined;
const populationFile = () => {
  population ??= loadJson<ReferencePopulation>(POPULATION_FILE, shippedPopulation);
  return population;
};

export async function answerReferencePopulation(): Promise<PopulationAnswer> {
  const [file, index] = await Promise.all([populationFile(), catalogIndex()]);
  return answerPopulation(file, (id) => index?.byId.get(id));
}

export async function answerCandidateFilms(part: number): Promise<CandidatePoolAnswer> {
  const [file, index] = await Promise.all([populationFile(), catalogIndex()]);
  return answerCandidatePool(file, (id) => index?.byId.get(id), part);
}

// Loaded on the first request and kept, like the catalog.
let similar: Promise<[SimilarTable | null, Record<string, string> | null]> | undefined;

export async function answerSimilarFilms(id: string): Promise<SimilarAnswer> {
  similar ??= Promise.all([
    loadJson<SimilarTable>(SIMILAR_FILE, shippedSimilar),
    loadJson<Record<string, string>>(LABELS_FILE, shippedLabels),
  ]);
  const [[table, names], index] = await Promise.all([similar, catalogIndex()]);
  const labels = names ?? {};
  return answerSimilar(
    id,
    table,
    (x) => index?.byId.get(x),
    (x) => (Object.hasOwn(labels, x) ? labels[x] : undefined),
  );
}

// Reading a public Letterboxd profile (ADR-0016): one page at a time. The person asks for a
// username; the server fetches that one public /films page and returns its parsed films and
// how many pages there are. The browser asks for each page and assembles the history. The
// body on an error carries only the kind, never the username or any title.
export type LetterboxdPageAnswer =
  | { status: 200; body: ParsedFilmsPage }
  | { status: 400 | 404 | 502; body: { error: string } };

// Matches the page cap the reader keeps; a page past it is not a request of ours.
const MAX_PAGE = 20;

export async function answerLetterboxdFilmsPage(
  username: string,
  page: number,
): Promise<LetterboxdPageAnswer> {
  if (!USERNAME.test(username) || !Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    return { status: 400, body: { error: 'invalid-request' } };
  }
  const result = await fetchFilmsPage(username, page);
  if (result.ok) return { status: 200, body: result.value };
  return { status: result.error === 'not-found' ? 404 : 502, body: { error: result.error } };
}
