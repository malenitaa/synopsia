// The server side of the composition: what must not reach the browser, such as reading files.
// Endpoints in src/routes/ ask for what they need here.
import { existsSync, readFileSync } from 'node:fs';
import { answerCandidates, type CandidatesAnswer } from '#adapters/catalog-api/answer.ts';
import {
  OWN_SHOWTIMES_HOSTS,
  OWN_SHOWTIMES_URL,
  ownBillboardFrom,
} from '#adapters/cinemas/own-file.ts';
import { answerFilmCard, CATALOG_ID, type FilmCardAnswer } from '#adapters/film-api/answer.ts';
import { readJsonFile } from '#adapters/json-file.ts';
import { answerLabels, type LabelsAnswer } from '#adapters/labels-api/answer.ts';
import { answerFilmsPage, type FilmsPageAnswer } from '#adapters/letterboxd-public/answer.ts';
import { fetchFilmsPage } from '#adapters/letterboxd-public/http-profile.ts';
import { callerOf, pageLimit } from '#adapters/letterboxd-public/rate-limit.ts';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import {
  answerCandidatePool,
  answerPopulation,
  type CandidatePoolAnswer,
  type PopulationAnswer,
} from '#adapters/population-api/answer.ts';
import { answerRarity, type RarityAnswer, type RarityFile } from '#adapters/rarity-api/answer.ts';
import { answerShowtimes, type ShowtimesAnswer } from '#adapters/showtimes-api/answer.ts';
import {
  answerSimilar,
  type SimilarAnswer,
  type SimilarTable,
} from '#adapters/similar-api/answer.ts';
import { billboardFrom, dayInBuenosAires } from '#adapters/sitedigo/billboard.ts';
import { fetchSitedigo } from '#adapters/sitedigo/read.ts';
import { type Poster, tmdbPosters } from '#adapters/tmdb/poster.ts';
import { loadCatalogIndex, readCatalog } from '#adapters/wikidata/catalog-file.ts';
import type { CatalogIndex } from '#domain/film-recognition.ts';
import { read } from '$app/server';
import shippedCatalog from '../catalog/films.json.gz?url';
import shippedLabels from '../catalog/labels.json.gz?url';
import shippedPeople from '../catalog/people.json.gz?url';
import shippedRarity from '../movielens/rarity.json.gz?url';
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
const PEOPLE_FILE = process.env.PEOPLE_FILE;
const RARITY_FILE = process.env.RARITY_FILE;
// A showtimes file on disk instead of reading the source, such as the synthetic one of the
// end-to-end tests: either Sitedigo's or our own, told apart by their shape.
const SHOWTIMES_FILE = process.env.SHOWTIMES_FILE;
// The showtimes come from Sitedigo (ADR-0021) unless SHOWTIMES_SOURCE is 'own': then from our
// own file, which the scheduled job publishes after reading the chains (ADR-0023).
const OWN_SHOWTIMES = process.env.SHOWTIMES_SOURCE === 'own';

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
let similar: Promise<SimilarTable | null> | undefined;
let names: Promise<Record<string, string> | null> | undefined;
const labelOf = async () => {
  names ??= loadJson<Record<string, string>>(LABELS_FILE, shippedLabels);
  const labels = (await names) ?? {};
  return (x: string) => (Object.hasOwn(labels, x) ? labels[x] : undefined);
};

export async function answerSimilarFilms(id: string): Promise<SimilarAnswer> {
  similar ??= loadJson<SimilarTable>(SIMILAR_FILE, shippedSimilar);
  const [table, label, index] = await Promise.all([similar, labelOf(), catalogIndex()]);
  return answerSimilar(id, table, (x) => index?.byId.get(x), label);
}

// Without TMDB_TOKEN there are no posters nor synopses, and the rest of the site works the same.
const posters = tmdbPosters(process.env.TMDB_TOKEN || undefined);

let rarity: Promise<RarityFile | null> | undefined;

export async function answerRarityTable(): Promise<RarityAnswer> {
  rarity ??= loadJson<RarityFile>(RARITY_FILE, shippedRarity);
  return answerRarity(await rarity);
}

export async function answerLabelsOf(body: unknown): Promise<LabelsAnswer> {
  return answerLabels(body, await labelOf());
}

export async function answerFilm(id: string): Promise<FilmCardAnswer> {
  const [label, index] = await Promise.all([labelOf(), catalogIndex()]);
  const tmdbId = CATALOG_ID.test(id) ? index?.byId.get(id)?.tmdbId : null;
  const synopsis = tmdbId ? await posters.synopsis(tmdbId) : null;
  return answerFilmCard(id, (x) => index?.byId.get(x), label, synopsis);
}

// The TMDB id of each person the app names, loaded on the first request and kept.
let people: Promise<Record<string, string> | null> | undefined;

/** The photo of a person, by their Wikidata id, or null when TMDB has none or cannot give it. */
export async function answerPhoto(id: string): Promise<Poster | null> {
  if (!CATALOG_ID.test(id)) return null;
  people ??= loadJson<Record<string, string>>(PEOPLE_FILE, shippedPeople);
  const ids = (await people) ?? {};
  const tmdbPersonId = Object.hasOwn(ids, id) ? ids[id] : undefined;
  if (!tmdbPersonId) return null;
  const photo = await posters.photo(tmdbPersonId);
  return photo.ok ? photo.value : null;
}

/** The poster of a catalog film, or null when it has none or TMDB cannot give it. */
export async function answerPoster(id: string): Promise<Poster | null> {
  if (!CATALOG_ID.test(id)) return null;
  const tmdbId = (await catalogIndex())?.byId.get(id)?.tmdbId;
  if (!tmdbId) return null;
  const poster = await posters.image(tmdbId);
  return poster.ok ? poster.value : null;
}

// Reading a public Letterboxd profile (ADR-0018): one page at a time. The person asks for a
// username; the server fetches that one public /films page and returns its parsed films and
// how many pages there are. The browser asks for each page and assembles the history. The
// body on an error carries only the kind, never the username or any title.
//
// One caller reads at most 100 pages in ten minutes: five profiles of the 20 pages a read is
// capped at, which no comparison needs more of. Everyone together reads at most 600, about one a
// second, however many addresses they come from.
const takePage = pageLimit({ perCaller: 100, inAll: 600, windowMs: 10 * 60 * 1000 });

export function answerLetterboxdFilmsPage(body: unknown, caller: string): Promise<FilmsPageAnswer> {
  return answerFilmsPage(body, () => takePage(callerOf(caller)), fetchFilmsPage);
}

// The Buenos Aires showtimes (ADR-0021, ADR-0023), read and kept for half an hour: the
// file changes a few times a day, and one read serves every visitor in that time. After a failed
// read the source is left alone for five minutes, however many visitors come; there is no retry
// within a request. Meanwhile the last file read is still shown, since it says when it was updated.
const SHOWTIMES_FOR = 30 * 60 * 1000;
const FAILED_READ_FOR = 5 * 60 * 1000;
type KeptRead = { until: number; source: Promise<unknown | null> };
let showtimes: KeptRead | undefined;

/** The billboard in either of the two files, told apart by their shape; null when it is neither. */
const billboardIn = (source: unknown, index: CatalogIndex | null, today: string) =>
  ownBillboardFrom(source, index, today) ?? billboardFrom(source, index, today);

/** The source's file, or null when it could not be read or is not the showtimes. */
async function readShowtimes(today: string): Promise<unknown | null> {
  const source = OWN_SHOWTIMES
    ? await fetchSitedigo(fetch, OWN_SHOWTIMES_URL, OWN_SHOWTIMES_HOSTS)
    : await fetchSitedigo();
  return billboardIn(source, null, today) ? source : null;
}

function showtimesSource(now: Date): Promise<unknown | null> {
  if (SHOWTIMES_FILE) return loadJson<unknown>(SHOWTIMES_FILE, '');
  const at = now.getTime();
  if (!showtimes || at > showtimes.until) {
    const before = showtimes?.source ?? null;
    const kept: KeptRead = {
      until: at + SHOWTIMES_FOR,
      source: readShowtimes(dayInBuenosAires(now)).then((source) => {
        if (source !== null) return source;
        kept.until = at + FAILED_READ_FOR;
        return before;
      }),
    };
    showtimes = kept;
  }
  return showtimes.source;
}

export async function answerShowtimesOfTheWeek(now = new Date()): Promise<ShowtimesAnswer> {
  const [source, index] = await Promise.all([showtimesSource(now), catalogIndex()]);
  // A file on disk is a snapshot: its own date is its today, so the tests do not age.
  const updated = (source as { updated?: unknown } | null)?.updated;
  const today =
    SHOWTIMES_FILE && typeof updated === 'string' ? updated.slice(0, 10) : dayInBuenosAires(now);
  return answerShowtimes(billboardIn(source, index, today));
}
