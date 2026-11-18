// The server side of the composition: what must not reach the browser, such as reading files.
// Endpoints in src/routes/ ask for what they need here.
import { existsSync, readFileSync } from 'node:fs';
import { answerCandidates, type CandidatesAnswer } from '#adapters/catalog-api/answer.ts';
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
import { loadCatalogIndex } from '#adapters/wikidata/catalog-file.ts';
import type { CatalogIndex } from '#domain/film-recognition.ts';

const CATALOG_FILE = process.env.CATALOG_FILE ?? 'data/catalog/films.json';
const POPULATION_FILE = process.env.POPULATION_FILE ?? 'data/population/reference.json';

// Loaded on the first lookup and kept: the catalog only changes when it is rebuilt.
let catalog: { index: CatalogIndex | null } | undefined;
const catalogIndex = () => {
  catalog ??= { index: loadCatalogIndex(CATALOG_FILE) };
  return catalog.index;
};

export function answerCatalogCandidates(body: unknown): CandidatesAnswer {
  return answerCandidates(catalogIndex(), body);
}

// Loaded on the first request and kept, like the catalog.
let population: { file: ReferencePopulation | null } | undefined;

/** Null when the file is not there or cannot be read: the app has to work without it. */
function loadPopulation(path: string): ReferencePopulation | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as ReferencePopulation;
  } catch {
    return null;
  }
}

const populationFile = () => {
  population ??= { file: loadPopulation(POPULATION_FILE) };
  return population.file;
};

export function answerReferencePopulation(): PopulationAnswer {
  const index = catalogIndex();
  return answerPopulation(populationFile(), (id) => index?.byId.get(id));
}

export function answerCandidateFilms(): CandidatePoolAnswer {
  const index = catalogIndex();
  return answerCandidatePool(populationFile(), (id) => index?.byId.get(id));
}

const SIMILAR_FILE = process.env.SIMILAR_FILE ?? 'data/population/similar.json';
const LABELS_FILE = process.env.LABELS_FILE ?? 'data/catalog/labels.json';

/** A JSON file the app can work without: null when it is not there or cannot be read. */
function loadJson<T>(path: string): T | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return null;
  }
}

// Loaded on the first request and kept, like the catalog.
let similar: { table: SimilarTable | null; labels: Record<string, string> } | undefined;

export function answerSimilarFilms(id: string): SimilarAnswer {
  similar ??= {
    table: loadJson<SimilarTable>(SIMILAR_FILE),
    labels: loadJson<Record<string, string>>(LABELS_FILE) ?? {},
  };
  const { table, labels } = similar;
  const index = catalogIndex();
  return answerSimilar(
    id,
    table,
    (x) => index?.byId.get(x),
    (x) => (Object.hasOwn(labels, x) ? labels[x] : undefined),
  );
}
