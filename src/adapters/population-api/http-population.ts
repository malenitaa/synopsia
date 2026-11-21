// The reference population as the browser sees it: one request to synopsia's own server.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Result } from '#domain/history.ts';
import type { Population } from '#ports/population.ts';
import {
  CANDIDATE_POOL_PATH,
  POPULATION_PATH,
  readCandidatePoolResponse,
  readPopulationResponse,
} from './protocol.ts';

export type PopulationError = { kind: 'population-unavailable' };

export function httpPopulation(send: typeof fetch = fetch) {
  return {
    async load(): Promise<
      Result<{ population: Population; reference: CatalogFilm[] }, PopulationError>
    > {
      try {
        const response = await send(POPULATION_PATH);
        const read = response.ok ? readPopulationResponse(await response.json()) : null;
        return read
          ? { ok: true, value: read }
          : { ok: false, error: { kind: 'population-unavailable' } };
      } catch {
        return { ok: false, error: { kind: 'population-unavailable' } };
      }
    },
  };
}

/** The films recommendations come from. The request carries nothing about the person. */
export function httpCandidatePool(send: typeof fetch = fetch) {
  return {
    async load(): Promise<Result<CatalogFilm[], PopulationError>> {
      try {
        const response = await send(CANDIDATE_POOL_PATH);
        const films = response.ok ? readCandidatePoolResponse(await response.json()) : null;
        return films
          ? { ok: true, value: films }
          : { ok: false, error: { kind: 'population-unavailable' } };
      } catch {
        return { ok: false, error: { kind: 'population-unavailable' } };
      }
    },
  };
}
