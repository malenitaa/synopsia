// The reference population as the browser sees it: one request to synopsia's own server.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Result } from '#domain/history.ts';
import type { Population } from '#ports/population.ts';
import {
  candidatePoolPath,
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

/**
 * The films recommendations come from. They come in parts: the first says how many there are
 * and the rest are asked for together. No request carries anything about the person.
 */
export function httpCandidatePool(send: typeof fetch = fetch) {
  const unavailable = { ok: false, error: { kind: 'population-unavailable' } } as const;
  async function part(n: number) {
    const response = await send(candidatePoolPath(n));
    return response.ok ? readCandidatePoolResponse(await response.json()) : null;
  }
  return {
    async load(): Promise<Result<CatalogFilm[], PopulationError>> {
      try {
        const first = await part(0);
        if (!first) return unavailable;
        const rest = await Promise.all(
          Array.from({ length: first.parts - 1 }, (_, i) => part(i + 1)),
        );
        const films = [...first.films];
        for (const next of rest) {
          if (!next) return unavailable;
          films.push(...next.films);
        }
        return { ok: true, value: films };
      } catch {
        return unavailable;
      }
    },
  };
}
