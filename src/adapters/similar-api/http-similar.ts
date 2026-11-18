// Similar films as the browser sees them: one request with the id of one film.
import type { Result } from '#domain/history.ts';
import { readSimilarResponse, type SimilarBody, similarPath } from './protocol.ts';

export type SimilarError = { kind: 'similar-unavailable' };

export function httpSimilarFilms(send: typeof fetch = fetch) {
  return {
    async load(id: string): Promise<Result<SimilarBody, SimilarError>> {
      try {
        const response = await send(similarPath(id));
        const read = response.ok ? readSimilarResponse(await response.json()) : null;
        return read
          ? { ok: true, value: read }
          : { ok: false, error: { kind: 'similar-unavailable' } };
      } catch {
        return { ok: false, error: { kind: 'similar-unavailable' } };
      }
    },
  };
}
