// The catalog as the browser sees it: a lookup on synopsia's own server.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Catalog } from '#ports/catalog.ts';
import {
  CANDIDATES_PATH,
  isImdbId,
  isYear,
  MAX_FILMS_PER_REQUEST,
  MAX_TITLE,
  readResponse,
} from './protocol.ts';

export function httpCatalog(send: typeof fetch = fetch): Catalog {
  return {
    async candidates(films) {
      const all: CatalogFilm[][] = [];
      try {
        // A long history goes in several requests, so none grows past what the server takes.
        for (let from = 0; from < films.length; from += MAX_FILMS_PER_REQUEST) {
          // Only title and year leave the browser, and the id IMDb gives the film when the
          // export brought it, whatever else the film carries. They are brought within what
          // the server takes, so one odd row cannot fail the whole lookup: a cut title, a
          // dropped year or a dropped id just finds no film.
          const batch = films
            .slice(from, from + MAX_FILMS_PER_REQUEST)
            .map(({ title, year, imdbId }) => ({
              title: title.slice(0, MAX_TITLE),
              year: year !== null && isYear(year) ? year : null,
              ...(isImdbId(imdbId) ? { imdbId } : {}),
            }));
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
