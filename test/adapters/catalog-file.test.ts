import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { readCatalog } from '#adapters/wikidata/catalog-file.ts';

// The catalog ships compressed with the app; a freshly built one on disk is plain JSON.
const plain = readFileSync('test/fixtures/catalog/films.json');

describe('catalog file', () => {
  it('reads the compressed catalog the same as the plain one', () => {
    const fromPlain = readCatalog(plain);
    expect(fromPlain?.byTitle.size).toBeGreaterThan(0);
    expect(readCatalog(gzipSync(plain))).toEqual(fromPlain);
  });

  it('answers null for bytes that are not a catalog, so the app works without it', () => {
    expect(readCatalog(gzipSync('{"films": 1}'))).toBeNull();
    expect(readCatalog(Uint8Array.from([0x1f, 0x8b, 1, 2, 3]))).toBeNull();
    expect(readCatalog(new TextEncoder().encode('not json'))).toBeNull();
  });
});
