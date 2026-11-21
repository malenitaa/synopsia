// Where adapters are plugged into the domain use cases, for the browser.
// Pages in src/routes/ ask for what they need here. What only the server may do, such as
// reading files, is plugged in composition.server.ts.

import { httpCatalog } from '#adapters/catalog-api/http-catalog.ts';
import { type FilmCardError, httpFilmCards } from '#adapters/film-api/http-film.ts';
import { type FilmCard, posterPath } from '#adapters/film-api/protocol.ts';
import { readImdbRatings } from '#adapters/imdb-export/read-ratings.ts';
import {
  type ExportFiles,
  filesFromZip,
  readLetterboxdExport,
} from '#adapters/letterboxd-export/read-export.ts';
import { httpLetterboxdPages } from '#adapters/letterboxd-public/http-pages.ts';
import {
  type LetterboxdError,
  readLetterboxdProfile,
} from '#adapters/letterboxd-public/read-profile.ts';
import { httpCandidatePool, httpPopulation } from '#adapters/population-api/http-population.ts';
import { buildCode, openCode } from '#adapters/profile-code/profile-code.ts';
import { seededRandom, systemSeed } from '#adapters/random/seeded-random.ts';
import { httpSimilarFilms } from '#adapters/similar-api/http-similar.ts';
import type { SimilarBody } from '#adapters/similar-api/protocol.ts';
import type { PlaceAmongPairs } from '#domain/among-pairs.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { compareTaste, type TasteComparison } from '#domain/compare-taste.ts';
import {
  countFilms,
  favoritesTheOtherHasNotSeen,
  whereTheyAgree,
  whereTheyClash,
} from '#domain/comparison.ts';
import { type DiceError, rollDice } from '#domain/dice.ts';
import { type FilmPair, filmPair } from '#domain/film-pair.ts';
import {
  type FilmRecognition,
  recognizeFilms,
  recognizeHistory,
} from '#domain/film-recognition.ts';
import { type GroupError, type GroupPick, pickFromWatchlists } from '#domain/group-watchlist.ts';
import {
  type Film,
  filmKey,
  type History,
  type ImportError,
  type Result,
} from '#domain/history.ts';
import { type Recommendation, recommend } from '#domain/recommendations.ts';
import type { CodeError, CodeLevel, SharedProfile } from '#domain/shared-profile.ts';
import { searchFilms } from '#domain/similar-films.ts';
import type { CatalogError } from '#ports/catalog.ts';
import type { Random } from '#ports/random.ts';

type Import = Result<History, ImportError>;

export function importLetterboxdZip(zip: Uint8Array): Import {
  const files = filesFromZip(zip);
  return files.ok ? readLetterboxdExport(files.value) : files;
}

export function importLetterboxdFolder(files: ExportFiles): Import {
  return readLetterboxdExport(files);
}

export function importImdbRatings(csv: Uint8Array): Import {
  return readImdbRatings(csv);
}

let random: Random | undefined;

export function rollTheDice(watchlist: readonly Film[]): Result<Film, DiceError> {
  random ??= seededRandom(systemSeed());
  return rollDice(watchlist, random);
}

const FILMS_PER_LIST = 10;

export function compareHistories(a: History, b: History) {
  return {
    counts: countFilms(a, b),
    agree: whereTheyAgree(a, b, FILMS_PER_LIST),
    clash: whereTheyClash(a, b, FILMS_PER_LIST),
    favoritesOfA: favoritesTheOtherHasNotSeen(a, b, FILMS_PER_LIST),
    favoritesOfB: favoritesTheOtherHasNotSeen(b, a, FILMS_PER_LIST),
  };
}

export function filmPairFor(place: PlaceAmongPairs): FilmPair {
  return filmPair(place);
}

export function buildProfileCode(history: History, level: CodeLevel): string {
  return buildCode(history, level);
}

export function openProfileCode(text: string): Result<SharedProfile, CodeError> {
  return openCode(text);
}

export function pickForTheGroup(
  watchlists: readonly (readonly Film[])[],
): Result<GroupPick[], GroupError> {
  return pickFromWatchlists(watchlists);
}

/** Looks the films of a history up in the catalog. Only titles and years leave the browser. */
export function recognizeFilmsOf(history: History): Promise<Result<FilmRecognition, CatalogError>> {
  return recognizeHistory(history, httpCatalog());
}

// Asked for once per visit and kept: it is the same for everyone. A failed load is not kept,
// so the next comparison tries again.
let population: ReturnType<ReturnType<typeof httpPopulation>['load']> | undefined;

/**
 * The compatibility of two histories, computed in the browser. The server is asked for the
 * catalog films of each history, by title and year only, and for the reference population as
 * a whole; neither request carries a rating.
 */
export async function tasteCompatibility(
  a: History,
  b: History,
): Promise<Result<TasteComparison, { kind: 'compatibility-unavailable' }>> {
  const unavailable = { ok: false, error: { kind: 'compatibility-unavailable' } } as const;
  population ??= httpPopulation().load();
  const [loaded, ofA, ofB] = await Promise.all([
    population,
    recognizeFilmsOf(a),
    recognizeFilmsOf(b),
  ]);
  if (!loaded.ok) population = undefined;
  if (!loaded.ok || !ofA.ok || !ofB.ok) return unavailable;
  const byKey = (recognition: FilmRecognition) =>
    new Map<string, CatalogFilm>(recognition.recognized.map((r) => [filmKey(r.film), r.catalog]));
  const result = compareTaste(
    a,
    b,
    { a: byKey(ofA.value), b: byKey(ofB.value) },
    loaded.value.population,
    loaded.value.reference,
    FILMS_PER_LIST,
  );
  return result ? { ok: true, value: result } : unavailable;
}

// Like the population, asked for once per visit and kept only when it arrived.
let candidatePool: ReturnType<ReturnType<typeof httpCandidatePool>['load']> | undefined;
const RECOMMENDATIONS = 20;

/**
 * Recommendations for a history, computed in the browser. The server is asked for the catalog
 * films of the history, by title and year only, and for the population and its candidate
 * films as a whole; no request carries a rating.
 */
export async function recommendationsFor(
  history: History,
): Promise<
  Result<{ films: Recommendation[]; outOf: number }, { kind: 'recommendations-unavailable' }>
> {
  const unavailable = { ok: false, error: { kind: 'recommendations-unavailable' } } as const;
  population ??= httpPopulation().load();
  candidatePool ??= httpCandidatePool().load();
  const [loaded, pool, recognition] = await Promise.all([
    population,
    candidatePool,
    recognizeFilmsOf(history),
  ]);
  if (!loaded.ok) population = undefined;
  if (!pool.ok) candidatePool = undefined;
  if (!loaded.ok || !pool.ok || !recognition.ok) return unavailable;
  const recognized = new Map<string, CatalogFilm>(
    recognition.value.recognized.map((r) => [filmKey(r.film), r.catalog]),
  );
  const films = recommend(
    history,
    recognized,
    pool.value,
    loaded.value.population,
    RECOMMENDATIONS,
  );
  return films ? { ok: true, value: { films, outOf: pool.value.length } } : unavailable;
}

/** The most rated films of the population, to pick one from. Asked for once per visit. */
export async function popularFilms(): Promise<
  Result<CatalogFilm[], { kind: 'films-unavailable' }>
> {
  candidatePool ??= httpCandidatePool().load();
  const pool = await candidatePool;
  if (pool.ok) return pool;
  candidatePool = undefined;
  return { ok: false, error: { kind: 'films-unavailable' } };
}

const SEARCH_RESULTS = 10;

export function findFilms(films: readonly CatalogFilm[], text: string): CatalogFilm[] {
  return searchFilms(films, text, SEARCH_RESULTS);
}

/** The films similar to one. Only its catalog id goes to the server. */
export function similarTo(
  id: string,
): Promise<Result<SimilarBody, { kind: 'similar-unavailable' }>> {
  return httpSimilarFilms().load(id);
}

/** The history of a public Letterboxd profile, read page by page from our own server. */
export function readLetterboxdUser(username: string): Promise<Result<History, LetterboxdError>> {
  return readLetterboxdProfile(username, httpLetterboxdPages());
}

/** The title, year and directors of one catalog film. Only its id goes to the server. */
export function filmCard(id: string): Promise<Result<FilmCard, FilmCardError>> {
  return httpFilmCards().load(id);
}

/** Where the poster of a catalog film is asked for, from our own server. */
export function posterOf(id: string): string {
  return posterPath(id);
}

/**
 * The cards of a few films that are not in your history, such as the group's options: they are
 * looked up in the catalog by title and year, and each one found is asked for by its id. A film
 * not found has no card.
 */
export type CardOf = { card: FilmCard; hasPoster: boolean } | null;

export async function cardsFor(films: readonly Film[]): Promise<CardOf[]> {
  const nothing = films.map(() => null);
  const candidates = await httpCatalog().candidates(films);
  if (!candidates.ok) return nothing;
  const found = recognizeFilms(films, candidates.value).recognized;
  return Promise.all(
    films.map(async (film) => {
      const catalog = found.find((r) => filmKey(r.film) === filmKey(film))?.catalog;
      if (!catalog) return null;
      const card = await httpFilmCards().load(catalog.id);
      return card.ok ? { card: card.value, hasPoster: catalog.tmdbId !== null } : null;
    }),
  );
}
