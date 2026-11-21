// The catalog as the browser sees it: a lookup on synopsia's own server.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Catalog } from '#ports/catalog.ts';
import { CANDIDATES_PATH, MAX_FILMS_PER_REQUEST, readResponse } from './protocol.ts';

export function httpCatalog(send: typeof fetch = fetch): Catalog {
  return {
    async candidates(films) {
      const all: CatalogFilm[][] = [];
      try {
        // A long history goes in several requests, so none grows past what the server takes.
        for (let from = 0; from < films.length; from += MAX_FILMS_PER_REQUEST) {
          // Only title and year leave the browser, whatever else the film carries.
          const batch = films
            .slice(from, from + MAX_FILMS_PER_REQUEST)
            .map(({ title, year }) => ({ title, year }));
          const response = await send(CANDIDATES_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ films: batch }),
          });
          const candidates = response.ok ? readResponse(await response.json(), batch.length) : null;
          if (!candidates) return { ok: false, error: { kind: 'catalog-unavailable' } };
          all.push(...candidates);
        }
      } catch {
        return { ok: false, error: { kind: 'catalog-unavailable' } };
      }
      return { ok: true, value: all };
    },
  };
}
