// The reference population as the browser sees it: one request to afinidad's own server.
import type { CatalogFilm } from '#domain/catalog.ts';
import type { Result } from '#domain/history.ts';
import type { Population } from '#ports/population.ts';
import { POPULATION_PATH, readPopulationResponse } from './protocol.ts';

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
