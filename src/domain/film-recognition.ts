// Finds the films of a history in the catalog. A film is recognized by its title and year,
// unless the export brings the id IMDb gives it: then that id is tried first.
import type { Catalog, CatalogError } from '#ports/catalog.ts';
import type { CatalogFilm } from './catalog.ts';
import { type Film, filmKey, type History, type Result } from './history.ts';

export interface CatalogIndex {
  byTitleAndYear: Map<string, CatalogFilm[]>;
  byTitle: Map<string, CatalogFilm[]>;
  byId: Map<string, CatalogFilm>;
  byImdbId: Map<string, CatalogFilm[]>;
}

export interface FilmRecognition {
  recognized: { film: Film; catalog: CatalogFilm }[];
  /** More than one catalog film fits: it is set aside instead of guessed. */
  ambiguous: Film[];
  unrecognized: Film[];
}

/** The same title written with other capitals, accents or punctuation is the same title. */
export function normalizeTitle(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function buildIndex(catalog: readonly CatalogFilm[]): CatalogIndex {
  const byTitleAndYear = new Map<string, CatalogFilm[]>();
  const byTitle = new Map<string, CatalogFilm[]>();
  const byId = new Map<string, CatalogFilm>();
  const byImdbId = new Map<string, CatalogFilm[]>();
  const add = (map: Map<string, CatalogFilm[]>, key: string, film: CatalogFilm) => {
    const list = map.get(key);
    if (list) list.push(film);
    else map.set(key, [film]);
  };
  for (const film of catalog) {
    byId.set(film.id, film);
    if (film.imdbId !== null) add(byImdbId, film.imdbId, film);
    // A film goes once under each of its titles, even if two of them normalize the same.
    for (const title of new Set([film.title, ...film.otherTitles].map(normalizeTitle))) {
      if (title === '') continue;
      add(byTitle, title, film);
      if (film.year !== null) add(byTitleAndYear, `${title}|${film.year}`, film);
    }
  }
  return { byTitleAndYear, byTitle, byId, byImdbId };
}

/**
 * The catalog films a film could be. An IMDb id the catalog knows settles it, whatever title
 * the export gives the film. Otherwise the year decides between films with the same title. A
 * year that is off by one is accepted only when a single film is next to it: sources disagree
 * on whether a film is from its festival year or its release year.
 */
export function candidatesFor(index: CatalogIndex, film: Film): CatalogFilm[] {
  const sameImdbId = film.imdbId === undefined ? undefined : index.byImdbId.get(film.imdbId);
  if (sameImdbId) return sameImdbId;
  const title = normalizeTitle(film.title);
  if (film.year === null) {
    const sameTitle = index.byTitle.get(title) ?? [];
    return sameTitle.length === 1 ? sameTitle : [];
  }
  const sameYear = index.byTitleAndYear.get(`${title}|${film.year}`);
  if (sameYear) return sameYear;
  const nextTo = [
    ...(index.byTitleAndYear.get(`${title}|${film.year - 1}`) ?? []),
    ...(index.byTitleAndYear.get(`${title}|${film.year + 1}`) ?? []),
  ];
  return nextTo.length === 1 ? nextTo : [];
}

/** Sorts each film by what the catalog answered for it. No film is dropped. */
export function recognizeFilms(
  films: readonly Film[],
  candidates: readonly (readonly CatalogFilm[])[],
): FilmRecognition {
  const recognition: FilmRecognition = { recognized: [], ambiguous: [], unrecognized: [] };
  films.forEach((film, i) => {
    const options = candidates[i] ?? [];
    const only = options[0];
    if (only === undefined) recognition.unrecognized.push(film);
    else if (options.length > 1) recognition.ambiguous.push(film);
    else recognition.recognized.push({ film, catalog: only });
  });
  return recognition;
}

/** Looks up every film of a history, watched or on the watchlist, once each. */
export async function recognizeHistory(
  history: History,
  catalog: Catalog,
): Promise<Result<FilmRecognition, CatalogError>> {
  const films = new Map<string, Film>();
  for (const { title, year, imdbId } of [...history.watched, ...history.watchlist]) {
    const film: Film = imdbId === undefined ? { title, year } : { title, year, imdbId };
    if (!films.has(filmKey(film))) films.set(filmKey(film), film);
  }
  const asked = [...films.values()];
  const answer = await catalog.candidates(asked);
  return answer.ok ? { ok: true, value: recognizeFilms(asked, answer.value) } : answer;
}

/** The catalog film a film of the history was recognized as, if it was. */
export function catalogFilmOf(
  recognition: FilmRecognition | null,
  film: Film,
): CatalogFilm | undefined {
  const key = filmKey(film);
  return recognition?.recognized.find((r) => filmKey(r.film) === key)?.catalog;
}
