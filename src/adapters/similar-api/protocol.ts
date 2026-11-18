// What travels between the browser and the server to ask for the films similar to one. The
// browser sends the catalog id of one film and nothing else; the answer is data from outside
// and is checked field by field.
import { readCatalogFilm } from '#adapters/catalog-api/protocol.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Shared, SimilarFilm } from '#domain/similar-films.ts';
import { KINDS, type Kind } from '#domain/taste-profile.ts';

export const similarPath = (id: string) => `/api/films/${encodeURIComponent(id)}/similar`;

/** What two films share, with its name when there is one. */
export type NamedShared = Shared & { label: string | null };

export interface SimilarBody {
  citation: string;
  film: CatalogFilm;
  similar: (Omit<SimilarFilm, 'shared'> & { shared: NamedShared[] })[];
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isShare = (x: unknown): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1;
const isKind = (x: unknown): x is Kind =>
  typeof x === 'string' && (KINDS as readonly string[]).includes(x);

function readShared(x: unknown): NamedShared | null {
  if (!isObject(x) || !isKind(x.kind) || typeof x.id !== 'string') return null;
  if (x.label !== null && typeof x.label !== 'string') return null;
  return { kind: x.kind, id: x.id, label: x.label };
}

/** The similar films, or null if the answer is not what it should be. */
export function readSimilarResponse(body: unknown): SimilarBody | null {
  if (!isObject(body) || typeof body.citation !== 'string' || !Array.isArray(body.similar)) {
    return null;
  }
  const film = readCatalogFilm(body.film);
  if (!film) return null;
  const similar: SimilarBody['similar'] = [];
  for (const item of body.similar) {
    if (!isObject(item) || !isShare(item.similarity) || !isShare(item.agreed)) return null;
    if (typeof item.raters !== 'number' || !Number.isInteger(item.raters) || item.raters < 0) {
      return null;
    }
    const other = readCatalogFilm(item.film);
    if (!other || !Array.isArray(item.shared)) return null;
    const shared: NamedShared[] = [];
    for (const s of item.shared) {
      const read = readShared(s);
      if (!read) return null;
      shared.push(read);
    }
    similar.push({
      film: other,
      similarity: item.similarity,
      raters: item.raters,
      agreed: item.agreed,
      shared,
    });
  }
  return { citation: body.citation, film, similar };
}
