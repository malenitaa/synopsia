import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex, candidatesFor } from '#domain/film-recognition.ts';
import type { Catalog } from '#ports/catalog.ts';

/** A catalog film with only what a test cares about. */
export function catalogFilm(
  id: string,
  title: string,
  year: number | null,
  extra: Partial<CatalogFilm> = {},
): CatalogFilm {
  return {
    id,
    title,
    otherTitles: [],
    year,
    imdbId: null,
    tmdbId: null,
    directors: [],
    cast: [],
    countries: [],
    composers: [],
    genres: [],
    ...extra,
  };
}

/** A catalog held in memory, answering like the real one. */
export function fakeCatalog(films: readonly CatalogFilm[]): Catalog {
  const index = buildIndex(films);
  return {
    candidates: async (asked) => ({ ok: true, value: asked.map((f) => candidatesFor(index, f)) }),
  };
}

/** A catalog that cannot be reached. */
export const unreachableCatalog: Catalog = {
  candidates: async () => ({ ok: false, error: { kind: 'catalog-unavailable' } }),
};
