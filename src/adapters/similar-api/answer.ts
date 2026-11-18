// The server side of similar films. It is told the id of one film and keeps nothing.
import type { SimilarEntry } from '#adapters/movielens/similar-films.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { similarFilms } from '#domain/similar-films.ts';
import type { SimilarBody } from './protocol.ts';

/** The file `npm run similar` writes. */
export interface SimilarTable {
  citation: string;
  films: Record<string, SimilarEntry[]>;
}

export type SimilarAnswer =
  | { status: 200; body: SimilarBody }
  | { status: 400; body: { error: 'invalid-request' } }
  | { status: 404; body: { error: 'unknown-film' } }
  | { status: 503; body: { error: 'similar-unavailable' } };

/**
 * `table` is null when the file could not be loaded. A decade is named by itself; anything
 * else by its label, or null when it has none.
 */
export function answerSimilar(
  id: string,
  table: SimilarTable | null,
  catalogFilm: (id: string) => CatalogFilm | undefined,
  label: (id: string) => string | undefined,
): SimilarAnswer {
  if (!/^Q\d+$/.test(id)) return { status: 400, body: { error: 'invalid-request' } };
  if (!table) return { status: 503, body: { error: 'similar-unavailable' } };
  const film = catalogFilm(id);
  const row = Object.hasOwn(table.films, id) ? table.films[id] : undefined;
  if (!film || !row) return { status: 404, body: { error: 'unknown-film' } };
  return {
    status: 200,
    body: {
      citation: table.citation,
      film,
      similar: similarFilms(film, row, catalogFilm).map((s) => ({
        ...s,
        shared: s.shared.map((x) => ({
          ...x,
          label: x.kind === 'decades' ? x.id : (label(x.id) ?? null),
        })),
      })),
    },
  };
}
