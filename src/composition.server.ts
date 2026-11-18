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
