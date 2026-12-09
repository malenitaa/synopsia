// Where adapters are plugged into the domain use cases, for the browser.
// Pages in src/routes/ ask for what they need here. What only the server may do, such as
// reading files, is plugged in composition.server.ts.

import { type BroughtFile, recognizeFiles } from '#adapters/brought-files/recognize.ts';
import { httpCatalog } from '#adapters/catalog-api/http-catalog.ts';
import { type FilmCardError, httpFilmCards } from '#adapters/film-api/http-film.ts';
import { type FilmCard, photoPath, posterPath } from '#adapters/film-api/protocol.ts';
import { readImdbRatings } from '#adapters/imdb-export/read-ratings.ts';
import { httpLabels } from '#adapters/labels-api/http-labels.ts';
import {
  filesFromZip,
  isExportFile,
  readLetterboxdExport,
} from '#adapters/letterboxd-export/read-export.ts';
import { httpLetterboxdPages } from '#adapters/letterboxd-public/http-pages.ts';
import {
  type LetterboxdError,
  readLetterboxdProfile,
} from '#adapters/letterboxd-public/read-profile.ts';
import { httpCandidatePool, httpPopulation } from '#adapters/population-api/http-population.ts';
import { codeInFragment, codeLink } from '#adapters/profile-code/link.ts';
import { buildCode, openCode } from '#adapters/profile-code/profile-code.ts';
import { seededRandom, systemSeed } from '#adapters/random/seeded-random.ts';
import { httpRarity } from '#adapters/rarity-api/http-rarity.ts';
import { httpShowtimes } from '#adapters/showtimes-api/http-showtimes.ts';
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
import {
  type Favorite,
  favoritesOf,
  type InCommon,
  inCommon,
  likedPeople,
} from '#domain/in-common.ts';
import { type Recommendation, recommend } from '#domain/recommendations.ts';
import type { CodeError, CodeLevel, SharedProfile } from '#domain/shared-profile.ts';
import {
  type Billboard,
  type OrderedBill,
  orderTheBill,
  type ShowtimesError,
} from '#domain/showtimes.ts';
import { searchFilms } from '#domain/similar-films.ts';
import type { CatalogError } from '#ports/catalog.ts';
import type { Random } from '#ports/random.ts';

type Import = Result<History, ImportError>;

export type { BroughtFile };
export { isExportFile };

/** What came out of the file field: a history read from an export, or a profile code opened. */
export type Brought =
  | { kind: 'history'; source: History['source']; result: Import }
  | { kind: 'code'; result: Result<SharedProfile, CodeError> };

/**
 * Reads whatever was brought to the file field, told apart by its content. A code is taken
 * only where `codes` says so: on the other person's side, not on yours.
 */
export function readBroughtFiles(
  files: readonly BroughtFile[],
  { codes }: { codes: boolean },
): Brought {
  const r = recognizeFiles(files, { codes });
  switch (r.kind) {
    case 'letterboxd-zip': {
      const unzipped = filesFromZip(r.bytes);
      const result = unzipped.ok ? readLetterboxdExport(unzipped.value) : unzipped;
      return { kind: 'history', source: 'letterboxd', result };
    }
    case 'letterboxd-files':
      return { kind: 'history', source: 'letterboxd', result: readLetterboxdExport(r.files) };
    case 'imdb':
      return { kind: 'history', source: 'imdb', result: readImdbRatings(r.bytes) };
    case 'code':
      return { kind: 'code', result: openCode(r.text) };
    case 'error':
      return { kind: 'history', source: 'letterboxd', result: { ok: false, error: r.error } };
  }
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

/** The code as a link that opens the comparison with it. */
export function profileCodeLink(origin: string, code: string): string {
  return codeLink(origin, code);
}

/** The profile the address of the page carries after its #, or null when it carries none. */
export function openProfileCodeInAddress(hash: string): Result<SharedProfile, CodeError> | null {
  const code = codeInFragment(hash);
  return code === null ? null : openCode(code);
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

// Like the population: the same for everyone, kept only when it arrived.
let rarity: ReturnType<ReturnType<typeof httpRarity>['load']> | undefined;
const IN_COMMON_PER_KIND = 3;

/** A person a comparison names: a match or one of the favorites side by side. */
type Named<T> = T & { name: string };

/** The comparison of two tastes, with what they have in common and their favorites. */
export type ComparedTaste = TasteComparison & {
  /** `titles` are the films behind each count, by their catalog title, oldest first. */
  inCommon: (Named<InCommon> & { titles: Record<'a' | 'b', Film[]> })[];
  favorites: Record<'a' | 'b', { director: Named<Favorite> | null; cast: Named<Favorite> | null }>;
  /** Whether the table of how common each match is could be had. */
  rarityKnown: boolean;
};

/**
 * The compatibility of two histories, computed in the browser. The server is asked for the
 * catalog films of each history, by title and year only, for the reference population and the
 * table of how common each match is as a whole, and for the names of the people shown by
 * their Wikidata ids; no request carries a rating. Without the table the matches still come,
 * without how common they are; a person with no name is left out.
 */
export async function tasteCompatibility(
  a: History,
  b: History,
): Promise<Result<ComparedTaste, { kind: 'compatibility-unavailable' }>> {
  const unavailable = { ok: false, error: { kind: 'compatibility-unavailable' } } as const;
  population ??= httpPopulation().load();
  rarity ??= httpRarity().load();
  const [loaded, ofA, ofB, table] = await Promise.all([
    population,
    recognizeFilmsOf(a),
    recognizeFilmsOf(b),
    rarity,
  ]);
  if (!loaded.ok) population = undefined;
  if (!table.ok) rarity = undefined;
  if (!loaded.ok || !ofA.ok || !ofB.ok) return unavailable;
  const byKey = (recognition: FilmRecognition) =>
    new Map<string, CatalogFilm>(recognition.recognized.map((r) => [filmKey(r.film), r.catalog]));
  const recognized = { a: byKey(ofA.value), b: byKey(ofB.value) };
  const result = compareTaste(
    a,
    b,
    recognized,
    loaded.value.population,
    loaded.value.reference,
    FILMS_PER_LIST,
  );
  if (!result) return unavailable;

  const likedA = likedPeople(a, recognized.a);
  const likedB = likedPeople(b, recognized.b);
  const shared = inCommon(likedA, likedB, table.ok ? table.value : null, IN_COMMON_PER_KIND);
  const favorites = { a: favoritesOf(likedA), b: favoritesOf(likedB) };
  const ids = [
    ...shared,
    ...[favorites.a, favorites.b].flatMap((f) => [f.director, f.cast]).filter((f) => f !== null),
  ].map((x) => x.id);
  const names = await httpLabels().names([...new Set(ids)]);
  const named = <T extends { id: string }>(x: T | null): Named<T> | null => {
    if (!x) return null;
    const name = names.get(x.id);
    return name === undefined ? null : { ...x, name };
  };
  const catalogFilms = new Map(
    [...recognized.a.values(), ...recognized.b.values()].map((film) => [film.id, film]),
  );
  const titled = (ids: readonly string[]): Film[] =>
    ids
      .flatMap((id) => catalogFilms.get(id) ?? [])
      .map(({ title, year }) => ({ title, year }))
      .sort((x, y) => (x.year ?? 0) - (y.year ?? 0) || (x.title < y.title ? -1 : 1));
  const side = (f: ReturnType<typeof favoritesOf>) => ({
    director: named(f.director),
    cast: named(f.cast),
  });
  return {
    ok: true,
    value: {
      ...result,
      inCommon: shared
        .map(named)
        .filter((x) => x !== null)
        .map((x) => ({ ...x, titles: { a: titled(x.liked.a), b: titled(x.liked.b) } })),
      favorites: { a: side(favorites.a), b: side(favorites.b) },
      rarityKnown: table.ok,
    },
  };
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

/** Where the photo of a person is asked for, by their Wikidata id, from our own server. */
export function photoOf(id: string): string {
  return photoPath(id);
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

/** The films on in Buenos Aires this week. The request carries nothing about the person. */
export function showtimesOfTheWeek(): Promise<Result<Billboard, ShowtimesError>> {
  return httpShowtimes().read();
}

/**
 * The films on the bill in the order of a person's taste, computed in the browser like the
 * recommendations. Null when the catalog or the population cannot be reached.
 */
export async function orderTheBillFor(
  billboard: Billboard,
  history: History,
): Promise<OrderedBill | null> {
  population ??= httpPopulation().load();
  const [loaded, recognition] = await Promise.all([population, recognizeFilmsOf(history)]);
  if (!loaded.ok) population = undefined;
  if (!loaded.ok || !recognition.ok) return null;
  const recognized = new Map<string, CatalogFilm>(
    recognition.value.recognized.map((r) => [filmKey(r.film), r.catalog]),
  );
  return orderTheBill(billboard, history, recognized, loaded.value.population);
}
