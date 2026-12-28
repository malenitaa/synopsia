// The SPARQL queries that build the catalog from the Wikidata query service.
import type { Attribute } from '#domain/catalog.ts';

/** A slice of films small enough for one query: a class, a range of sitelinks, maybe a year. */
export interface FilmSet {
  class: string;
  minSitelinks: number;
  maxSitelinks: number;
  /** Only films released that year. */
  year?: number;
}

/** What a query asks for: a slice of films, or some films by their id. */
export type Selection = FilmSet | { ids: readonly string[] };

export const PROPERTY: Record<Attribute, string> = {
  directors: 'P57',
  cast: 'P161',
  countries: 'P495',
  composers: 'P86',
  genres: 'P136',
};

const FILM = 'Q11424';
// Wikidata types some films only as one of these, so they are asked for apart: animated film,
// television film, short film, silent film, anime film and animated feature film. Studio
// Ghibli's films, for one, are typed only as anime films.
const OTHER_CLASSES = ['Q202866', 'Q506240', 'Q24862', 'Q226730', 'Q20650540', 'Q29168811'];
// A film is a "film project" in Wikidata until around the day it opens. Without them, what cinemas
// have just opened would be missing from any catalog built before that day.
const FILM_PROJECT = 'Q18011172';
// Sitelinks stand in for popularity. The ranges keep each query under the service's time limit.
const RANGES: [number, number][] = [
  [40, 9999],
  [25, 39],
  [18, 24],
  [14, 17],
  [12, 13],
  [10, 11],
  [8, 9],
  [7, 7],
  [6, 6],
  [5, 5],
];
const RECENT_YEARS = 5;

/** Films with 5 or more sitelinks, plus recent ones that have not gathered articles yet. */
export function filmSets(currentYear: number): FilmSet[] {
  const sets: FilmSet[] = RANGES.map(([minSitelinks, maxSitelinks]) => ({
    class: FILM,
    minSitelinks,
    maxSitelinks,
  }));
  for (const cls of [...OTHER_CLASSES, FILM_PROJECT])
    sets.push({ class: cls, minSitelinks: 5, maxSitelinks: 9999 });
  for (let year = currentYear - RECENT_YEARS + 1; year <= currentYear; year++) {
    sets.push({ class: FILM, minSitelinks: 2, maxSitelinks: 4, year });
  }
  return sets;
}

export function selector(set: Selection): string {
  if ('ids' in set) return `VALUES ?f { ${set.ids.map((id) => `wd:${id}`).join(' ')} }`;
  const range = `?f wdt:P31 wd:${set.class} ; wikibase:sitelinks ?s . FILTER(?s >= ${set.minSitelinks} && ?s <= ${set.maxSitelinks})`;
  return set.year === undefined
    ? range
    : `${range} ?f wdt:P577 ?released . FILTER(YEAR(?released) = ${set.year})`;
}

/**
 * One row per film. Since 2024 Wikidata stores many titles as a "mul" (multilingual) label
 * instead of an "en" one, so both are asked for: with "en" alone a third of the most linked
 * films would come back without a title.
 */
export function filmsQuery(set: Selection): string {
  return `SELECT ?f (SAMPLE(?en) AS ?label) (SAMPLE(?mul) AS ?any) (MIN(YEAR(?d)) AS ?year) (SAMPLE(?i) AS ?imdb) (SAMPLE(?m) AS ?tmdb) WHERE { ${selector(set)} OPTIONAL { ?f rdfs:label ?en FILTER(LANG(?en) = 'en') } OPTIONAL { ?f rdfs:label ?mul FILTER(LANG(?mul) = 'mul') } OPTIONAL { ?f wdt:P577 ?d } OPTIONAL { ?f wdt:P345 ?i } OPTIONAL { ?f wdt:P4947 ?m } } GROUP BY ?f`;
}

/**
 * Every title of each film: its titles, in any language, its English and multilingual aliases,
 * and its British and Canadian labels. Sites such as Letterboxd name a film by its common title,
 * which Wikidata often keeps as an alias: "The Empire Strikes Back" or "Se7en", not the label.
 * Letterboxd also spells some titles the British way, which Wikidata keeps only in the "en-gb"
 * label: "Pyjamas" where the "en" label says "Pajamas".
 */
export function titlesQuery(set: Selection): string {
  return `SELECT DISTINCT ?f ?v WHERE { ${selector(set)} { ?f wdt:P1476 ?v } UNION { ?f skos:altLabel ?v FILTER(LANG(?v) IN ('en', 'mul')) } UNION { ?f rdfs:label ?v FILTER(LANG(?v) IN ('en-gb', 'en-ca')) } }`;
}

/**
 * The Spanish label and aliases of each film, asked apart from the other titles because both in
 * one query pass the service's time limit. The Buenos Aires cinemas name a film only in Spanish.
 */
export function spanishTitlesQuery(set: Selection): string {
  return `SELECT DISTINCT ?f ?v WHERE { ${selector(set)} { ?f rdfs:label ?v } UNION { ?f skos:altLabel ?v } FILTER(LANG(?v) IN ('es', 'es-419')) }`;
}

/** One row per film and value. Values that are not an item, such as "unknown", are left out. */
export function attributeQuery(set: Selection, attribute: Attribute): string {
  return `SELECT DISTINCT ?f ?v WHERE { ${selector(set)} ?f wdt:${PROPERTY[attribute]} ?v . FILTER(isIRI(?v)) }`;
}

/**
 * The English and multilingual label of each item, for the names shown next to a film. The ids
 * come from the catalog, but each one is checked so nothing but an item can go into the query.
 */
export function labelsQuery(ids: readonly string[]): string {
  if (ids.length === 0) throw new Error('no ids to ask labels for');
  for (const id of ids) {
    if (!/^Q\d+$/.test(id)) throw new Error('an id is not a Wikidata item');
  }
  const values = ids.map((id) => `wd:${id}`).join(' ');
  return `SELECT ?f (SAMPLE(?en) AS ?label) (SAMPLE(?mul) AS ?any) WHERE { VALUES ?f { ${values} } OPTIONAL { ?f rdfs:label ?en FILTER(LANG(?en) = 'en') } OPTIONAL { ?f rdfs:label ?mul FILTER(LANG(?mul) = 'mul') } } GROUP BY ?f`;
}

/**
 * The TMDB person id of each person, so their photo can be shown. Like the labels, every id is
 * checked so nothing but an item can go into the query.
 */
export function tmdbPeopleQuery(ids: readonly string[]): string {
  if (ids.length === 0) throw new Error('no ids to ask TMDB ids for');
  for (const id of ids) {
    if (!/^Q\d+$/.test(id)) throw new Error('an id is not a Wikidata item');
  }
  const values = ids.map((id) => `wd:${id}`).join(' ');
  return `SELECT ?f ?tmdb WHERE { VALUES ?f { ${values} } ?f wdt:P4985 ?tmdb }`;
}
