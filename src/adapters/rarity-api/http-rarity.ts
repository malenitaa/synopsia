// The table of how common a match is, as the browser sees it: one request to synopsia's own
// server.
import type { Result } from '#domain/history.ts';
import type { PeopleTable } from '#domain/in-common.ts';
import { RARITY_PATH, readRarityResponse } from './protocol.ts';

export type RarityError = { kind: 'rarity-unavailable' };

export function httpRarity(send: typeof fetch = fetch) {
  return {
    async load(): Promise<Result<PeopleTable, RarityError>> {
      try {
        const response = await send(RARITY_PATH);
        const read = response.ok ? readRarityResponse(await response.json()) : null;
        return read
          ? { ok: true, value: read }
          : { ok: false, error: { kind: 'rarity-unavailable' } };
      } catch {
        return { ok: false, error: { kind: 'rarity-unavailable' } };
      }
    },
  };
}
