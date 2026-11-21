import type { CatalogFilm } from '#domain/catalog.ts';
import type { Film, Result } from '#domain/history.ts';

export type CatalogError = { kind: 'catalog-unavailable' };

/** Where the films synopsia knows are looked up. */
export interface Catalog {
  /** For each film asked, in the same order, the catalog films it could be. */
  candidates(films: readonly Film[]): Promise<Result<CatalogFilm[][], CatalogError>>;
}
