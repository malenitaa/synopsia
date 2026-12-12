// Turns the CSV answers of the Wikidata query service into the catalog.
import { ATTRIBUTES, type Attribute, type CatalogFilm } from '#domain/catalog.ts';
import { tableWithColumns } from '../csv.ts';

/** The answers for one set of films: the films, their titles and each attribute. */
export interface SetAnswers {
  films: string;
  titles: string;
  attributes: Record<Attribute, string>;
}

export interface CatalogSummary {
  films: number;
  withYear: number;
  withImdbId: number;
  withTmdbId: number;
  /** Films that only had a multilingual label. */
  titledByMulOnly: number;
  /** Films left out because they had no title in English or multilingual. */
  withoutTitle: number;
  withAttribute: Record<Attribute, number>;
}

class UnexpectedAnswer extends Error {}

const id = (uri: string) => uri.slice(uri.lastIndexOf('/') + 1);

function rows(csv: string, columns: readonly string[], what: string) {
  const r = tableWithColumns(csv, columns);
  if (!r.ok && 'unreadable' in r) throw new UnexpectedAnswer(`${what}: unclosed CSV quote`);
  if (!r.ok) throw new UnexpectedAnswer(`${what}: missing columns ${r.missing.join(', ')}`);
  return r.table.rows;
}

function pairs(csv: string, what: string): [string, string][] {
  return rows(csv, ['f', 'v'], what).map((r) => [id(r.f ?? ''), r.v ?? '']);
}

/**
 * Builds the catalog from the answers of every set. A film that shows up in two sets is kept
 * once. Lists are sorted so that two runs over the same data write the same file.
 */
export function buildCatalog(answers: readonly SetAnswers[]): {
  films: CatalogFilm[];
  summary: CatalogSummary;
} {
  const films = new Map<string, CatalogFilm>();
  let titledByMulOnly = 0;
  let withoutTitle = 0;

  for (const answer of answers) {
    for (const r of rows(answer.films, ['f', 'label', 'any', 'year', 'imdb', 'tmdb'], 'films')) {
      const filmId = id(r.f ?? '');
      if (films.has(filmId)) continue;
      const title = r.label || r.any || '';
      if (title === '') {
        withoutTitle++;
        continue;
      }
      if (!r.label) titledByMulOnly++;
      const year = Number(r.year);
      films.set(filmId, {
        id: filmId,
        title,
        otherTitles: r.any && r.any !== title ? [r.any] : [],
        year: r.year && Number.isInteger(year) ? year : null,
        imdbId: r.imdb || null,
        tmdbId: r.tmdb || null,
        directors: [],
        cast: [],
        countries: [],
        composers: [],
        genres: [],
      });
    }
  }

  for (const answer of answers) {
    for (const [filmId, other] of pairs(answer.titles, 'titles')) {
      const film = films.get(filmId);
      if (film && other !== '' && other !== film.title && !film.otherTitles.includes(other)) {
        film.otherTitles.push(other);
      }
    }
    for (const attribute of ATTRIBUTES) {
      for (const [filmId, value] of pairs(answer.attributes[attribute], attribute)) {
        const list = films.get(filmId)?.[attribute];
        const valueId = id(value);
        if (list && !list.includes(valueId)) list.push(valueId);
      }
    }
  }

  const sorted = [...films.values()].sort((a, b) =>
    a.id.localeCompare(b.id, 'en', { numeric: true }),
  );
  for (const film of sorted) {
    film.otherTitles.sort();
    for (const attribute of ATTRIBUTES) film[attribute].sort();
  }

  const count = (has: (f: CatalogFilm) => boolean) => sorted.filter(has).length;
  return {
    films: sorted,
    summary: {
      films: sorted.length,
      withYear: count((f) => f.year !== null),
      withImdbId: count((f) => f.imdbId !== null),
      withTmdbId: count((f) => f.tmdbId !== null),
      titledByMulOnly,
      withoutTitle,
      withAttribute: {
        directors: count((f) => f.directors.length > 0),
        cast: count((f) => f.cast.length > 0),
        countries: count((f) => f.countries.length > 0),
        composers: count((f) => f.composers.length > 0),
        genres: count((f) => f.genres.length > 0),
      },
    },
  };
}

/**
 * The Spanish titles of each film of the catalog that are not already among its titles, by id.
 * They live apart from the catalog: only the showtimes job reads them, to find the films the
 * Buenos Aires cinemas name in Spanish, and with the English titles they would make a few films
 * of an export ambiguous.
 */
export function spanishTitlesFrom(
  answers: readonly string[],
  films: readonly CatalogFilm[],
): Record<string, string[]> {
  const known = new Map(films.map((f) => [f.id, new Set([f.title, ...f.otherTitles])]));
  const spanish = new Map<string, Set<string>>();
  for (const answer of answers) {
    for (const [filmId, title] of pairs(answer, 'Spanish titles')) {
      if (title === '' || known.get(filmId)?.has(title) !== false) continue;
      const set = spanish.get(filmId) ?? new Set<string>();
      spanish.set(filmId, set.add(title));
    }
  }
  return Object.fromEntries(
    [...spanish]
      .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
      .map(([filmId, titles]) => [filmId, [...titles].sort()]),
  );
}
