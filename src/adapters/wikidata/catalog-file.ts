// Loads the catalog that `npm run catalog` built. Server only: it reads a file from disk.
import { existsSync, readFileSync } from 'node:fs';
import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex, type CatalogIndex } from '#domain/film-recognition.ts';

/** Null when the file is not there or cannot be read: the app has to work without it. */
export function loadCatalogIndex(path: string): CatalogIndex | null {
  if (!existsSync(path)) return null;
  try {
    const films: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return Array.isArray(films) ? buildIndex(films as CatalogFilm[]) : null;
  } catch {
    return null;
  }
}
