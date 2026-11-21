// Loads the catalog that `npm run catalog` built. Server only: it reads a file from disk.
import { existsSync, readFileSync } from 'node:fs';
import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex, type CatalogIndex } from '#domain/film-recognition.ts';
import { readJsonFile } from '../json-file.ts';

/** Null when the file is not there or cannot be read: the app has to work without it. */
export function loadCatalogIndex(path: string): CatalogIndex | null {
  return existsSync(path) ? readCatalog(readFileSync(path)) : null;
}

/** Reads the catalog as plain JSON or gzip, the way it ships with the app. */
export function readCatalog(bytes: Uint8Array): CatalogIndex | null {
  const films = readJsonFile(bytes);
  return Array.isArray(films) ? buildIndex(films as CatalogFilm[]) : null;
}
