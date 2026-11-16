// The films afinidad knows, with the attributes the model learns from.

/** People, countries and genres are Wikidata ids, such as "Q42574". */
export interface CatalogFilm {
  /** Wikidata id of the film. */
  id: string;
  title: string;
  /** Other titles the same film goes by, such as its original title. */
  otherTitles: string[];
  year: number | null;
  imdbId: string | null;
  tmdbId: string | null;
  directors: string[];
  cast: string[];
  countries: string[];
  composers: string[];
  genres: string[];
}

export const ATTRIBUTES = ['directors', 'cast', 'countries', 'composers', 'genres'] as const;
export type Attribute = (typeof ATTRIBUTES)[number];
