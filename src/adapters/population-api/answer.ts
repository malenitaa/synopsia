// The server side of the reference population. It answers the same file to everyone and
// receives nothing from the person asking.
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import type { CandidatePoolBody, PopulationBody } from './protocol.ts';

export type PopulationAnswer =
  | { status: 200; body: PopulationBody }
  | { status: 503; body: { error: 'population-unavailable' } };

/**
 * `reference` is null when the population file could not be loaded. Without its fitted
 * settings or its table of pairs there is no compatibility to compute, so it is unavailable.
 */
export function answerPopulation(
  reference: ReferencePopulation | null,
  catalogFilm: (id: string) => CatalogFilm | undefined,
): PopulationAnswer {
  if (!reference?.taste || !reference.compatibility || !reference.pairs) {
    return { status: 503, body: { error: 'population-unavailable' } };
  }
  return {
    status: 200,
    body: {
      source: reference.source,
      citation: reference.citation,
      baseAgreement: reference.summary.baseAgreement,
      typicalSpread: reference.summary.typicalSpread,
      films: reference.films,
      taste: reference.taste,
      compatibility: reference.compatibility,
      pairs: reference.pairs,
      reference: reference.reference.flatMap((id) => {
        const film = catalogFilm(id);
        return film ? [film] : [];
      }),
    },
  };
}

/**
 * How many films go in one answer. A host limits how much one answer can weigh, and the whole
 * list is several megabytes, so it is served in parts of about one.
 */
export const FILMS_PER_PART = 2500;

export type CandidatePoolAnswer =
  | { status: 200; body: CandidatePoolBody }
  | { status: 400; body: { error: 'invalid-request' } }
  | { status: 503; body: { error: 'population-unavailable' } };

/**
 * One part of the catalog films of the most rated films of the population, most rated first,
 * and how many parts there are.
 */
export function answerCandidatePool(
  reference: ReferencePopulation | null,
  catalogFilm: (id: string) => CatalogFilm | undefined,
  part: number,
  perPart: number = FILMS_PER_PART,
): CandidatePoolAnswer {
  if (!reference?.popular) return { status: 503, body: { error: 'population-unavailable' } };
  const films = reference.popular.flatMap((id) => {
    const film = catalogFilm(id);
    return film ? [film] : [];
  });
  const parts = Math.max(1, Math.ceil(films.length / perPart));
  if (!Number.isInteger(part) || part < 0 || part >= parts) {
    return { status: 400, body: { error: 'invalid-request' } };
  }
  return { status: 200, body: { films: films.slice(part * perPart, (part + 1) * perPart), parts } };
}
